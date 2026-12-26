package ge.ticketebi.ticketebi_backend.controllers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import ge.ticketebi.ticketebi_backend.domain.dto.MessageResponse;
import ge.ticketebi.ticketebi_backend.services.OrderService;
import ge.ticketebi.ticketebi_backend.services.PaymentGateway;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments/stripe")
@RequiredArgsConstructor
@Slf4j
public class StripeWebhookController {

    private final PaymentGateway paymentGateway;
    private final OrderService orderService;
    private final ObjectMapper objectMapper;

    @PostMapping("/webhook")
    public ResponseEntity<MessageResponse> handleWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String signatureHeader
    ) {
        if (!paymentGateway.verifyWebhookSignature(payload, signatureHeader)) {
            log.warn("Rejected Stripe webhook with invalid signature");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Invalid Stripe signature"));
        }

        try {
            JsonNode event = objectMapper.readTree(payload);
            String eventType = event.path("type").asText("");
            String sessionId = event.path("data").path("object").path("id").asText(null);

            if (sessionId != null && !sessionId.isBlank()) {
                switch (eventType) {
                    case "checkout.session.completed" -> orderService.confirmPaidCheckoutSession(sessionId);
                    case "checkout.session.expired" -> orderService.expirePendingCheckoutSession(sessionId);
                    default -> log.debug("Ignoring Stripe webhook event type: {}", eventType);
                }
            }
        } catch (Exception ex) {
            log.error("Failed to process Stripe webhook", ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Webhook processing error"));
        }

        return ResponseEntity.ok(new MessageResponse("Webhook processed"));
    }
}
