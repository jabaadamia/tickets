package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.dto.*;
import ge.ticketebi.ticketebi_backend.domain.entities.*;
import ge.ticketebi.ticketebi_backend.domain.events.OrderConfirmedEvent;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.exceptions.ResourceNotFoundException;
import ge.ticketebi.ticketebi_backend.mappers.Mapper;
import ge.ticketebi.ticketebi_backend.repositories.OrderRepository;
import ge.ticketebi.ticketebi_backend.repositories.TicketRepository;
import ge.ticketebi.ticketebi_backend.repositories.TicketTypeRepository;
import ge.ticketebi.ticketebi_backend.security.qr.QrTokenService;
import ge.ticketebi.ticketebi_backend.services.OrderService;
import ge.ticketebi.ticketebi_backend.services.PaymentGateway;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final TicketRepository ticketRepository;
    private final TicketTypeRepository ticketTypeRepository;
    private final Mapper<OrderEntity, OrderResponse> orderMapper;
    private final QrTokenService qrTokenService;
    private final ApplicationEventPublisher eventPublisher;
    private final OrderExpirationService orderExpirationService;
    private final PaymentGateway paymentGateway;

    @Value("${app.orders.draft-reservation-minutes:10}")
    private long draftReservationMinutes = 10;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl = "http://localhost:3000";

    @Override
    public OrderResponse createDraftOrder(CreateOrderRequest request, User user) {
        orderExpirationService.expireDraftOrders();

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new InvalidRequestException("Order must contain at least one item");
        }

        Map<Long, Integer> mergedItems = mergeAndValidateItems(request.getItems());
        List<Long> ticketTypeIds = mergedItems.keySet().stream().sorted().toList();
        List<TicketTypeEntity> lockedTicketTypes = ticketTypeRepository.findAllByIdInForUpdate(ticketTypeIds);
        if (lockedTicketTypes.size() != ticketTypeIds.size()) {
            throw new ResourceNotFoundException("One or more ticket types do not exist");
        }

        LocalDateTime now = LocalDateTime.now();
        Map<Long, TicketTypeEntity> ticketTypeById = lockedTicketTypes.stream()
                .collect(Collectors.toMap(TicketTypeEntity::getId, t -> t));

        OrderEntity order = new OrderEntity();
        order.setOrderNumber(generateUniqueOrderNumber());
        order.setUser(user);
        order.setStatus(OrderStatus.DRAFT);
        order.setContactEmail(resolveContactEmail(request.getContactEmail(), user.getEmail()));
        order.setExpiresAt(now.plusMinutes(draftReservationMinutes));

        BigDecimal subTotal = BigDecimal.ZERO;
        List<OrderItemEntity> orderItems = new ArrayList<>();
        Long orderEventId = null;

        for (Map.Entry<Long, Integer> entry : mergedItems.entrySet()) {
            TicketTypeEntity ticketType = ticketTypeById.get(entry.getKey());
            int quantity = entry.getValue();
            EventEntity event = ticketType.getEvent();
            if (event.isDeleted()) {
                throw new InvalidRequestException("Event is no longer available");
            }
            if (event.getDate() != null && event.getDate().isBefore(now)) {
                throw new InvalidRequestException("Cannot purchase tickets for a past event");
            }

            Long ticketEventId = event.getId();
            if (orderEventId == null) {
                orderEventId = ticketEventId;
            } else if (!orderEventId.equals(ticketEventId)) {
                throw new InvalidRequestException("Order items must belong to the same event");
            }

            validateSaleWindow(now, ticketType);
            if (quantity > ticketType.getMaxPurchase()) {
                throw new InvalidRequestException("Quantity exceeds max purchase for ticket type: " + ticketType.getName());
            }
            if (!ticketType.reserveTickets(quantity)) {
                throw new InvalidRequestException("Not enough tickets available for: " + ticketType.getName());
            }

            BigDecimal lineTotal = ticketType.getPrice()
                    .multiply(BigDecimal.valueOf(quantity))
                    .setScale(2, RoundingMode.HALF_UP);

            OrderItemEntity item = OrderItemEntity.builder()
                    .order(order)
                    .ticketType(ticketType)
                    .quantity(quantity)
                    .unitPrice(ticketType.getPrice())
                    .lineTotal(lineTotal)
                    .build();

            orderItems.add(item);
            subTotal = subTotal.add(lineTotal);
        }

        order.setOrderItems(orderItems);
        order.setSubTotalAmount(subTotal);
        order.setTotalAmount(subTotal);

        ticketTypeRepository.saveAll(lockedTicketTypes);
        OrderEntity saved = orderRepository.save(order);
        return orderMapper.mapTo(saved);
    }

    @Override
    public CheckoutSessionResponse createCheckoutSession(Long orderId, User user) {
        orderExpirationService.expireDraftOrders();

        OrderEntity order = orderRepository.findByIdAndUserForUpdate(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.COMPLETED) {
            throw new InvalidRequestException("Order is already confirmed");
        }
        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REFUNDED) {
            throw new InvalidRequestException("Order cannot be checked out in current state");
        }
        if (order.getOrderItems() == null || order.getOrderItems().isEmpty()) {
            throw new InvalidRequestException("Order does not contain any items");
        }
        LocalDateTime now = LocalDateTime.now();
        if (isHoldExpired(order, now)) {
            orderExpirationService.expireSingleOrderInNewTx(order.getId());
            throw new InvalidRequestException("Reservation expired. Create a new order to continue.");
        }

        if (!paymentGateway.isStripeEnabled()) {
            return CheckoutSessionResponse.builder()
                    .provider("MOCK")
                    .build();
        }

        // Reuse existing open Stripe checkout URL if user returns and clicks Pay again
        if (order.getStatus() == OrderStatus.PENDING
                && order.getExternalSessionId() != null
                && order.getPaymentUrl() != null) {
            return CheckoutSessionResponse.builder()
                    .provider("STRIPE")
                    .sessionId(order.getExternalSessionId())
                    .checkoutUrl(order.getPaymentUrl())
                    .build();
        }

        String base = frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : frontendUrl;
        String successUrl = base + "/orders/" + order.getId()
                + "?payment=success&session_id={CHECKOUT_SESSION_ID}";
        String cancelUrl = base + "/orders/" + order.getId() + "?payment=cancelled";

        PaymentGateway.CheckoutSessionResult result =
                paymentGateway.createCheckoutSession(order, successUrl, cancelUrl);

        order.setStatus(OrderStatus.PENDING);
        order.setPaymentProvider("STRIPE");
        order.setExternalSessionId(result.sessionId());
        order.setPaymentUrl(result.checkoutUrl());
        orderRepository.save(order);

        return CheckoutSessionResponse.builder()
                .provider("STRIPE")
                .sessionId(result.sessionId())
                .checkoutUrl(result.checkoutUrl())
                .build();
    }

    @Override
    public OrderResponse verifyPayment(Long orderId, String sessionId, User user) {
        OrderEntity order = orderRepository.findByIdAndUserForUpdate(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.COMPLETED) {
            return orderMapper.mapTo(order);
        }
        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REFUNDED) {
            throw new InvalidRequestException("Order cannot be confirmed in current state");
        }

        String expectedSessionId = order.getExternalSessionId();
        if (expectedSessionId == null || expectedSessionId.isBlank()) {
            throw new InvalidRequestException("No active checkout session found for this order");
        }
        if (sessionId != null && !sessionId.isBlank() && !expectedSessionId.equals(sessionId.trim())) {
            throw new InvalidRequestException("Checkout session does not match this order");
        }

        PaymentGateway.PaymentSessionStatus sessionStatus = paymentGateway.getSessionStatus(expectedSessionId);
        if (!sessionStatus.isPaid()) {
            return orderMapper.mapTo(order);
        }

        validatePaidAmount(order, sessionStatus);
        return finalizeOrderAndIssueTickets(order, "STRIPE");
    }

    @Override
    public void confirmPaidCheckoutSession(String sessionId) {
        orderRepository.findByExternalSessionIdForUpdate(sessionId).ifPresent(order -> {
            if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.COMPLETED) {
                return;
            }
            if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REFUNDED) {
                log.warn("Stripe webhook reported payment for cancelled order {}", order.getOrderNumber());
                return;
            }
            PaymentGateway.PaymentSessionStatus status = paymentGateway.getSessionStatus(sessionId);
            if (!status.isPaid()) {
                log.warn("Stripe session {} is not marked paid; ignoring completion webhook", sessionId);
                return;
            }
            validatePaidAmount(order, status);
            finalizeOrderAndIssueTickets(order, "STRIPE");
        });
    }

    @Override
    public void expirePendingCheckoutSession(String sessionId) {
        orderRepository.findByExternalSessionIdForUpdate(sessionId).ifPresent(order -> {
            if (order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.DRAFT) {
                releaseReservation(order);
                order.setStatus(OrderStatus.CANCELLED);
                order.setExpiresAt(null);
                orderRepository.save(order);
            }
        });
    }

    @Override
    public OrderResponse confirmOrder(Long orderId, User user) {
        if (paymentGateway != null && paymentGateway.isStripeEnabled()) {
            throw new InvalidRequestException(
                    "Direct confirmation is disabled. Please complete payment through Stripe checkout."
            );
        }

        orderExpirationService.expireDraftOrders();

        OrderEntity order = orderRepository.findByIdAndUserForUpdate(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.COMPLETED) {
            throw new InvalidRequestException("Order is already confirmed");
        }
        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REFUNDED) {
            throw new InvalidRequestException("Order cannot be confirmed in current state");
        }
        if (order.getOrderItems() == null || order.getOrderItems().isEmpty()) {
            throw new InvalidRequestException("Order does not contain any items");
        }
        LocalDateTime now = LocalDateTime.now();
        if (isHoldExpired(order, now)) {
            orderExpirationService.expireSingleOrderInNewTx(order.getId());
            throw new InvalidRequestException("Draft reservation expired. Create a new draft order.");
        }

        return finalizeOrderAndIssueTickets(order, "MOCK");
    }

    @Override
    public OrderResponse cancelOrder(Long orderId, User user) {
        orderExpirationService.expireDraftOrders();

        OrderEntity order = orderRepository.findByIdAndUserForUpdate(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (order.getStatus() == OrderStatus.CONFIRMED ||
                order.getStatus() == OrderStatus.COMPLETED ||
                order.getStatus() == OrderStatus.REFUNDED) {
            throw new InvalidRequestException("Confirmed/completed/refunded orders cannot be cancelled");
        }

        if (order.getStatus() == OrderStatus.DRAFT || order.getStatus() == OrderStatus.PENDING) {
            releaseReservation(order);
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setExpiresAt(null);
        return orderMapper.mapTo(orderRepository.save(order));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(User user) {
        return orderRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(orderMapper::mapTo)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getMyOrderById(Long orderId, User user) {
        OrderEntity order = orderRepository.findByIdAndUser(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return orderMapper.mapTo(order);
    }

    private OrderResponse finalizeOrderAndIssueTickets(OrderEntity order, String provider) {
        Map<Long, TicketTypeEntity> lockedById = lockTicketTypesForOrder(order);
        for (OrderItemEntity item : order.getOrderItems()) {
            TicketTypeEntity lockedType = lockedById.get(item.getTicketType().getId());
            EventEntity event = lockedType.getEvent();
            if (event.isDeleted()) {
                throw new InvalidRequestException("Event is no longer available");
            }
            int quantity = item.getQuantity();
            if (!lockedType.confirmPurchase(quantity)) {
                throw new InvalidRequestException("Reservation is no longer valid for: " + lockedType.getName());
            }
        }

        List<TicketEntity> tickets = new ArrayList<>();
        for (OrderItemEntity item : order.getOrderItems()) {
            TicketTypeEntity ticketType = lockedById.get(item.getTicketType().getId());
            for (int i = 0; i < item.getQuantity(); i++) {
                TicketEntity ticket = new TicketEntity();
                ticket.setOrder(order);
                ticket.setTicketType(ticketType);
                ticket.setEmail(order.getContactEmail());
                ticket.setTicketNumber(generateUniqueTicketNumber());
                ticket.setQrCode(qrTokenService.generateForTicket(ticket));
                tickets.add(ticket);
            }
        }

        order.getTicketsOrdered().addAll(tickets);
        order.setStatus(OrderStatus.CONFIRMED);
        order.setPaymentProvider(provider);
        order.setPaidAt(LocalDateTime.now());
        order.setExpiresAt(null);

        ticketTypeRepository.saveAll(lockedById.values());
        ticketRepository.saveAll(tickets);
        OrderEntity saved = orderRepository.save(order);
        eventPublisher.publishEvent(new OrderConfirmedEvent(saved.getId()));
        return orderMapper.mapTo(saved);
    }

    private void validatePaidAmount(OrderEntity order, PaymentGateway.PaymentSessionStatus status) {
        long expectedMinor = StripePaymentGateway.toMinorUnits(order.getTotalAmount());
        if (status.amountTotal() != null && status.amountTotal() != expectedMinor) {
            throw new InvalidRequestException("Paid amount does not match order total");
        }
    }

    private void releaseReservation(OrderEntity order) {
        Map<Long, TicketTypeEntity> lockedById = lockTicketTypesForOrder(order);
        for (OrderItemEntity item : order.getOrderItems()) {
            TicketTypeEntity lockedType = lockedById.get(item.getTicketType().getId());
            lockedType.releaseReservedTickets(item.getQuantity());
        }
        ticketTypeRepository.saveAll(lockedById.values());
    }

    private Map<Long, TicketTypeEntity> lockTicketTypesForOrder(OrderEntity order) {
        List<Long> ticketTypeIds = order.getOrderItems().stream()
                .map(oi -> oi.getTicketType().getId())
                .distinct()
                .sorted()
                .toList();

        List<TicketTypeEntity> lockedTicketTypes = ticketTypeRepository.findAllByIdInForUpdate(ticketTypeIds);
        if (lockedTicketTypes.size() != ticketTypeIds.size()) {
            throw new ResourceNotFoundException("One or more ticket types do not exist");
        }
        return lockedTicketTypes.stream()
                .collect(Collectors.toMap(TicketTypeEntity::getId, tt -> tt));
    }

    private boolean isHoldExpired(OrderEntity order, LocalDateTime now) {
        return (order.getStatus() == OrderStatus.DRAFT || order.getStatus() == OrderStatus.PENDING)
                && order.getExpiresAt() != null
                && order.getExpiresAt().isBefore(now);
    }

    private Map<Long, Integer> mergeAndValidateItems(List<CreateOrderItemRequest> items) {
        Map<Long, Integer> mergedItems = new LinkedHashMap<>();
        for (CreateOrderItemRequest item : items) {
            if (item.getTicketTypeId() == null) {
                throw new InvalidRequestException("ticketTypeId is required");
            }
            if (item.getQuantity() == null || item.getQuantity() < 1) {
                throw new InvalidRequestException("quantity must be greater than 0");
            }
            mergedItems.merge(item.getTicketTypeId(), item.getQuantity(), Integer::sum);
        }
        return mergedItems;
    }

    private void validateSaleWindow(LocalDateTime now, TicketTypeEntity ticketType) {
        if (now.isBefore(ticketType.getSaleStartTime()) || now.isAfter(ticketType.getSaleEndTime())) {
            throw new InvalidRequestException("Sale period is closed for ticket type: " + ticketType.getName());
        }
    }

    private String resolveContactEmail(String requestedEmail, String fallbackEmail) {
        if (requestedEmail != null && !requestedEmail.isBlank()) {
            return requestedEmail.trim();
        }
        return fallbackEmail;
    }

    private String generateUniqueOrderNumber() {
        return "ORD-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }

    private String generateUniqueTicketNumber() {
        return "TKT-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
    }
}
