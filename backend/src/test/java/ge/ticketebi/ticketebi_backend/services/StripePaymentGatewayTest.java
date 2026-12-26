package ge.ticketebi.ticketebi_backend.services;

import com.fasterxml.jackson.databind.ObjectMapper;
import ge.ticketebi.ticketebi_backend.services.impl.StripePaymentGateway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class StripePaymentGatewayTest {

    private StripePaymentGateway gateway;
    private static final String WEBHOOK_SECRET = "whsec_test_secret_12345";

    @BeforeEach
    void setUp() {
        gateway = new StripePaymentGateway(new ObjectMapper());
        ReflectionTestUtils.setField(gateway, "secretKey", "sk_test_dummy");
        ReflectionTestUtils.setField(gateway, "webhookSecret", WEBHOOK_SECRET);
        ReflectionTestUtils.setField(gateway, "currency", "gel");
    }

    @Test
    void toMinorUnits_shouldConvertGelToTetriAccurately() {
        assertThat(StripePaymentGateway.toMinorUnits(new BigDecimal("49.99"))).isEqualTo(4999L);
        assertThat(StripePaymentGateway.toMinorUnits(new BigDecimal("120.00"))).isEqualTo(12000L);
    }

    @Test
    void verifyWebhookSignature_shouldAcceptValidSignature() throws Exception {
        String payload = "{\"id\":\"evt_1\",\"type\":\"checkout.session.completed\"}";
        long now = Instant.now().getEpochSecond();
        String sig = hmacHex(now + "." + payload, WEBHOOK_SECRET);
        String header = "t=" + now + ",v1=" + sig;

        assertThat(gateway.verifyWebhookSignature(payload, header)).isTrue();
    }

    @Test
    void verifyWebhookSignature_shouldRejectTamperedPayload() throws Exception {
        String payload = "{\"id\":\"evt_1\",\"type\":\"checkout.session.completed\"}";
        long now = Instant.now().getEpochSecond();
        String sig = hmacHex(now + "." + payload, WEBHOOK_SECRET);
        String header = "t=" + now + ",v1=" + sig;

        assertThat(gateway.verifyWebhookSignature(payload + " ", header)).isFalse();
    }

    @Test
    void verifyWebhookSignature_shouldRejectExpiredTimestamp() throws Exception {
        String payload = "{\"id\":\"evt_1\"}";
        long oldTs = Instant.now().getEpochSecond() - 600;
        String sig = hmacHex(oldTs + "." + payload, WEBHOOK_SECRET);
        String header = "t=" + oldTs + ",v1=" + sig;

        assertThat(gateway.verifyWebhookSignature(payload, header)).isFalse();
    }

    private String hmacHex(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}
