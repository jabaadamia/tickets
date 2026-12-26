package ge.ticketebi.ticketebi_backend.services.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderItemEntity;
import ge.ticketebi.ticketebi_backend.exceptions.InvalidRequestException;
import ge.ticketebi.ticketebi_backend.services.PaymentGateway;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@Slf4j
public class StripePaymentGateway implements PaymentGateway {

    private static final String STRIPE_API_BASE = "https://api.stripe.com/v1";
    private static final long WEBHOOK_TOLERANCE_SECONDS = 300L;
    private static final long STRIPE_MIN_EXPIRY_SECONDS = 1860L; // 31 min (> Stripe's 30m minimum)

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${app.payments.stripe.secret-key:}")
    private String secretKey = "";

    @Value("${app.payments.stripe.webhook-secret:}")
    private String webhookSecret = "";

    @Value("${app.payments.currency:gel}")
    private String currency = "gel";

    public StripePaymentGateway(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder()
                .baseUrl(STRIPE_API_BASE)
                .build();
    }

    @Override
    public boolean isStripeEnabled() {
        return secretKey != null && !secretKey.isBlank();
    }

    @Override
    public CheckoutSessionResult createCheckoutSession(
            OrderEntity order,
            String successUrl,
            String cancelUrl
    ) {
        ensureConfigured();

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("mode", "payment");
        form.add("success_url", successUrl);
        form.add("cancel_url", cancelUrl);
        form.add("client_reference_id", String.valueOf(order.getId()));
        form.add("expires_at", String.valueOf(Instant.now().getEpochSecond() + STRIPE_MIN_EXPIRY_SECONDS));
        if (order.getContactEmail() != null && !order.getContactEmail().isBlank()) {
            form.add("customer_email", order.getContactEmail());
        }
        form.add("metadata[orderId]", String.valueOf(order.getId()));
        form.add("metadata[orderNumber]", order.getOrderNumber());
        form.add("metadata[app]", "ticketebi");

        String normalizedCurrency = currency.trim().toLowerCase(Locale.ROOT);
        List<OrderItemEntity> items = order.getOrderItems();
        for (int i = 0; i < items.size(); i++) {
            OrderItemEntity item = items.get(i);
            long unitAmountMinor = toMinorUnits(item.getUnitPrice());
            String eventTitle = item.getTicketType().getEvent() != null
                    ? item.getTicketType().getEvent().getTitle()
                    : "Event Ticket";
            String productName = eventTitle + " — " + item.getTicketType().getName();

            form.add("line_items[" + i + "][price_data][currency]", normalizedCurrency);
            form.add("line_items[" + i + "][price_data][unit_amount]", String.valueOf(unitAmountMinor));
            form.add("line_items[" + i + "][price_data][product_data][name]", productName);
            form.add("line_items[" + i + "][quantity]", String.valueOf(item.getQuantity()));
        }

        try {
            String responseBody = restClient.post()
                    .uri("/checkout/sessions")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + secretKey.trim())
                    .header("Idempotency-Key", "ticketebi-checkout-" + order.getOrderNumber())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(String.class);

            JsonNode json = objectMapper.readTree(responseBody);
            String sessionId = json.path("id").asText(null);
            String checkoutUrl = json.path("url").asText(null);
            if (sessionId == null || checkoutUrl == null) {
                throw new InvalidRequestException("Stripe did not return a valid checkout session");
            }
            return new CheckoutSessionResult(sessionId, checkoutUrl);
        } catch (RestClientResponseException ex) {
            log.error("Stripe createCheckoutSession failed with status {}: {}",
                    ex.getStatusCode(), ex.getResponseBodyAsString());
            throw new InvalidRequestException("Payment provider could not initialize checkout session");
        } catch (InvalidRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Unexpected error calling Stripe createCheckoutSession", ex);
            throw new InvalidRequestException("Unable to reach payment provider. Please try again.");
        }
    }

    @Override
    public PaymentSessionStatus getSessionStatus(String sessionId) {
        ensureConfigured();
        if (sessionId == null || sessionId.isBlank()) {
            throw new InvalidRequestException("Missing Stripe session ID");
        }

        try {
            String responseBody = restClient.get()
                    .uri("/checkout/sessions/{id}", sessionId.trim())
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + secretKey.trim())
                    .retrieve()
                    .body(String.class);

            JsonNode json = objectMapper.readTree(responseBody);
            return new PaymentSessionStatus(
                    json.path("id").asText(null),
                    json.path("status").asText(null),
                    json.path("payment_status").asText(null),
                    json.hasNonNull("amount_total") ? json.path("amount_total").asLong() : null,
                    json.path("currency").asText(null)
            );
        } catch (RestClientResponseException ex) {
            log.error("Stripe getSessionStatus failed with status {}: {}",
                    ex.getStatusCode(), ex.getResponseBodyAsString());
            throw new InvalidRequestException("Could not verify payment status with Stripe");
        } catch (Exception ex) {
            log.error("Unexpected error calling Stripe getSessionStatus", ex);
            throw new InvalidRequestException("Unable to verify payment status. Please try again.");
        }
    }

    @Override
    public boolean verifyWebhookSignature(String payload, String signatureHeader) {
        if (webhookSecret == null || webhookSecret.isBlank()
                || payload == null
                || signatureHeader == null || signatureHeader.isBlank()) {
            return false;
        }

        String timestamp = null;
        List<String> signatures = new ArrayList<>();
        for (String part : signatureHeader.split(",")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length != 2) continue;
            if ("t".equals(kv[0])) {
                timestamp = kv[1];
            } else if ("v1".equals(kv[0])) {
                signatures.add(kv[1]);
            }
        }
        if (timestamp == null || signatures.isEmpty()) {
            return false;
        }

        long ts;
        try {
            ts = Long.parseLong(timestamp);
        } catch (NumberFormatException ex) {
            return false;
        }
        if (Math.abs(Instant.now().getEpochSecond() - ts) > WEBHOOK_TOLERANCE_SECONDS) {
            return false;
        }

        String signedPayload = timestamp + "." + payload;
        byte[] expected = computeHmacSha256Hex(signedPayload, webhookSecret.trim())
                .getBytes(StandardCharsets.UTF_8);

        for (String candidate : signatures) {
            if (MessageDigest.isEqual(expected, candidate.getBytes(StandardCharsets.UTF_8))) {
                return true;
            }
        }
        return false;
    }

    public static long toMinorUnits(BigDecimal amount) {
        return amount.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();
    }

    private void ensureConfigured() {
        if (!isStripeEnabled()) {
            throw new InvalidRequestException("Stripe payments are not configured on this server");
        }
    }

    private String computeHmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", ex);
        }
    }
}
