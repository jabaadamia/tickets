ALTER TABLE orders
    ADD COLUMN payment_provider VARCHAR(32),
    ADD COLUMN external_session_id VARCHAR(255) UNIQUE,
    ADD COLUMN payment_url TEXT,
    ADD COLUMN paid_at TIMESTAMP(6);
