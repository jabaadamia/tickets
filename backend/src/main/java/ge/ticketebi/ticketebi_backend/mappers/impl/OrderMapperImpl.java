package ge.ticketebi.ticketebi_backend.mappers.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.OrderItemResponse;
import ge.ticketebi.ticketebi_backend.domain.dto.OrderResponse;
import ge.ticketebi.ticketebi_backend.domain.dto.TicketResponse;
import ge.ticketebi.ticketebi_backend.domain.entities.EventEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderItemEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderStatus;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class OrderMapperImpl implements Mapper<OrderEntity, OrderResponse> {

    @Override
    public OrderResponse mapTo(OrderEntity order) {
        List<OrderItemResponse> itemResponses = order.getOrderItems() == null
                ? List.of()
                : order.getOrderItems().stream()
                .map(item -> OrderItemResponse.builder()
                        .ticketTypeId(item.getTicketType().getId())
                        .ticketTypeName(item.getTicketType().getName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .lineTotal(item.getLineTotal())
                        .build())
                .toList();

        List<TicketResponse> ticketResponses = order.getTicketsOrdered() == null
                ? List.of()
                : order.getTicketsOrdered().stream()
                .map(TicketMapperImpl::toDto)
                .toList();

        EventEntity event = resolveEvent(order);
        Long expiresInSeconds = null;
        if ((order.getStatus() == OrderStatus.DRAFT || order.getStatus() == OrderStatus.PENDING)
                && order.getExpiresAt() != null) {
            expiresInSeconds = Math.max(0L, Duration.between(LocalDateTime.now(), order.getExpiresAt()).getSeconds());
        }

        return OrderResponse.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .contactEmail(order.getContactEmail())
                .subTotalAmount(order.getSubTotalAmount())
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .expiresAt(order.getExpiresAt())
                .expiresInSeconds(expiresInSeconds)
                .paymentProvider(order.getPaymentProvider())
                .paidAt(order.getPaidAt())
                .eventId(event != null ? event.getId() : null)
                .eventTitle(event != null ? event.getTitle() : null)
                .eventDate(event != null ? event.getDate() : null)
                .eventThumbnailUrl(event != null ? event.getThumbnailUrl() : null)
                .locationName(event != null && event.getLocation() != null ? event.getLocation().getName() : null)
                .items(itemResponses)
                .tickets(ticketResponses)
                .build();
    }

    private EventEntity resolveEvent(OrderEntity order) {
        if (order.getOrderItems() != null) {
            for (OrderItemEntity item : order.getOrderItems()) {
                if (item.getTicketType() != null && item.getTicketType().getEvent() != null) {
                    return item.getTicketType().getEvent();
                }
            }
        }
        return null;
    }

    @Override
    public OrderEntity mapFrom(OrderResponse orderResponse) {
        throw new UnsupportedOperationException("OrderResponse to OrderEntity mapping is not supported");
    }
}
