package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderItemEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderStatus;
import ge.ticketebi.ticketebi_backend.domain.entities.TicketTypeEntity;
import ge.ticketebi.ticketebi_backend.repositories.OrderRepository;
import ge.ticketebi.ticketebi_backend.repositories.TicketTypeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderExpirationService {

    private final OrderRepository orderRepository;
    private final TicketTypeRepository ticketTypeRepository;

    private static final List<OrderStatus> EXPIRABLE_STATUSES =
            List.of(OrderStatus.DRAFT, OrderStatus.PENDING);

    @Scheduled(fixedDelayString = "${app.orders.cleanup-interval-ms:30000}")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void expireDraftOrders() {
        LocalDateTime now = LocalDateTime.now();
        List<OrderEntity> expiredDrafts = orderRepository.findByStatusInAndExpiresAtBeforeForUpdate(
                EXPIRABLE_STATUSES, now);
        if (expiredDrafts.isEmpty()) {
            return;
        }
        int expiredCount = 0;
        for (OrderEntity order : expiredDrafts) {
            if (EXPIRABLE_STATUSES.contains(order.getStatus())
                    && order.getExpiresAt() != null
                    && order.getExpiresAt().isBefore(now)) {
                releaseAndCancel(order);
                expiredCount++;
            }
        }
        if (expiredCount > 0) {
            log.info("Expired {} stale unpaid order(s)", expiredCount);
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void expireSingleOrderInNewTx(Long orderId) {
        orderRepository.findByIdForUpdate(orderId).ifPresent(order -> {
            LocalDateTime now = LocalDateTime.now();
            if (EXPIRABLE_STATUSES.contains(order.getStatus())
                    && order.getExpiresAt() != null
                    && order.getExpiresAt().isBefore(now)) {
                releaseAndCancel(order);
            }
        });
    }

    private void releaseAndCancel(OrderEntity order) {
        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            List<Long> ticketTypeIds = order.getOrderItems().stream()
                    .map(oi -> oi.getTicketType().getId())
                    .distinct()
                    .sorted()
                    .toList();
            List<TicketTypeEntity> lockedTypes = ticketTypeRepository.findAllByIdInForUpdate(ticketTypeIds);
            Map<Long, TicketTypeEntity> lockedById = lockedTypes.stream()
                    .collect(Collectors.toMap(TicketTypeEntity::getId, tt -> tt));
            for (OrderItemEntity item : order.getOrderItems()) {
                TicketTypeEntity lockedType = lockedById.get(item.getTicketType().getId());
                if (lockedType != null) {
                    lockedType.releaseReservedTickets(item.getQuantity());
                }
            }
            ticketTypeRepository.saveAll(lockedById.values());
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setExpiresAt(null);
        orderRepository.save(order);
    }
}
