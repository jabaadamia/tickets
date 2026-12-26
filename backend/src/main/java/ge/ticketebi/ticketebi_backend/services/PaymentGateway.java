package ge.ticketebi.ticketebi_backend.services;

import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;

public interface PaymentGateway {

    boolean isStripeEnabled();

    CheckoutSessionResult createCheckoutSession(OrderEntity order, String successUrl, String cancelUrl);

    PaymentSessionStatus getSessionStatus(String sessionId);

    boolean verifyWebhookSignature(String payload, String signatureHeader);

    record CheckoutSessionResult(String sessionId, String checkoutUrl) {}

    record PaymentSessionStatus(
            String sessionId,
            String status,
            String paymentStatus,
            Long amountTotal,
            String currency
    ) {
        public boolean isPaid() {
            return "paid".equalsIgnoreCase(paymentStatus);
        }
    }
}
