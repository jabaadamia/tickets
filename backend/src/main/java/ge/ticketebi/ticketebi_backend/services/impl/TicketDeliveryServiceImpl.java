package ge.ticketebi.ticketebi_backend.services.impl;

import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.TicketEntity;
import ge.ticketebi.ticketebi_backend.repositories.OrderRepository;
import ge.ticketebi.ticketebi_backend.repositories.TicketRepository;
import ge.ticketebi.ticketebi_backend.services.QrImageService;
import ge.ticketebi.ticketebi_backend.services.TicketDeliveryService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TicketDeliveryServiceImpl implements TicketDeliveryService {

    private static final DateTimeFormatter EVENT_DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final OrderRepository orderRepository;
    private final TicketRepository ticketRepository;
    private final JavaMailSender mailSender;
    private final QrImageService qrImageService;
    private final TransactionTemplate transactionTemplate;

    @Value("${spring.mail.username:no-reply@ticketebi.local}")
    private String fromEmail;

    private record TicketSnapshot(
            String ticketNumber,
            String qrCode,
            String ticketTypeName,
            BigDecimal price,
            String seatInfo
    ) {}

    private record DeliverySnapshot(
            String orderNumber,
            String contactEmail,
            BigDecimal totalAmount,
            String eventTitle,
            String eventDate,
            List<TicketSnapshot> tickets
    ) {}

    @Override
    public void sendOrderTickets(Long orderId) {
        // Load required fields inside a short read-only transaction so DB connections
        // are released before QR generation and SMTP network I/O.
        DeliverySnapshot snapshot = transactionTemplate.execute(status -> {
            status.setRollbackOnly();
            OrderEntity order = orderRepository.findById(orderId)
                    .orElseThrow(() -> new IllegalStateException("Order not found for ticket delivery: " + orderId));

            List<TicketEntity> tickets = ticketRepository.findByOrder(order);
            if (tickets.isEmpty()) {
                return null;
            }

            TicketEntity firstTicket = tickets.getFirst();
            String eventTitle = firstTicket.getTicketType().getEvent().getTitle();
            String eventDate = firstTicket.getTicketType().getEvent().getDate().format(EVENT_DATE_FORMATTER);

            List<TicketSnapshot> ticketSnapshots = tickets.stream()
                    .map(t -> new TicketSnapshot(
                            t.getTicketNumber(),
                            t.getQrCode(),
                            t.getTicketType().getName(),
                            t.getTicketType().getPrice(),
                            t.getSeatInfo()
                    ))
                    .toList();

            return new DeliverySnapshot(
                    order.getOrderNumber(),
                    order.getContactEmail(),
                    order.getTotalAmount(),
                    eventTitle,
                    eventDate,
                    ticketSnapshots
            );
        });

        if (snapshot == null) {
            return;
        }

        try {
            var message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromEmail);
            helper.setTo(snapshot.contactEmail());
            helper.setSubject("Your tickets for order " + snapshot.orderNumber());
            helper.setText(buildBody(snapshot), false);

            for (TicketSnapshot ticket : snapshot.tickets()) {
                byte[] qrPng = qrImageService.generatePng(ticket.qrCode(), 360);
                helper.addAttachment(
                        "ticket-" + ticket.ticketNumber() + ".png",
                        new ByteArrayResource(qrPng)
                );
            }

            mailSender.send(message);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to deliver tickets for order " + snapshot.orderNumber(), ex);
        }
    }

    private String buildBody(DeliverySnapshot snapshot) {
        StringBuilder builder = new StringBuilder();
        builder.append("Hello,\n\n");
        builder.append("Your order has been confirmed.\n\n");
        builder.append("Order: ").append(snapshot.orderNumber()).append('\n');
        builder.append("Event: ").append(snapshot.eventTitle()).append('\n');
        builder.append("Date: ").append(snapshot.eventDate()).append("\n\n");
        builder.append("Total: ").append(snapshot.totalAmount()).append(" GEL\n\n");
        builder.append("Tickets:\n");
        int index = 1;
        for (TicketSnapshot ticket : snapshot.tickets()) {
            String seatInfo = ticket.seatInfo() == null || ticket.seatInfo().isBlank()
                    ? "N/A"
                    : ticket.seatInfo();
            builder.append(index++).append(". ")
                    .append("Number: ").append(ticket.ticketNumber())
                    .append(" | Type: ").append(ticket.ticketTypeName())
                    .append(" | Price: ").append(ticket.price())
                    .append(" | Seat: ").append(seatInfo)
                    .append('\n');
        }
        builder.append("\nQR code images are attached to this email.\n");
        return builder.toString();
    }
}
