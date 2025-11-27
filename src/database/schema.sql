-- Orders table to store order history
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) PRIMARY KEY,
    type VARCHAR(20) NOT NULL,
    token_in VARCHAR(44) NOT NULL,
    token_out VARCHAR(44) NOT NULL,
    amount_in DECIMAL(20, 8) NOT NULL,
    slippage DECIMAL(5, 4) NOT NULL,
    status VARCHAR(20) NOT NULL,
    selected_dex VARCHAR(20),
    executed_price DECIMAL(20, 8),
    amount_out DECIMAL(20, 8),
    tx_hash VARCHAR(88),
    error TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_type ON orders(type);

-- DEX quotes table for analytics
CREATE TABLE IF NOT EXISTS dex_quotes (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(36) REFERENCES orders(id),
    dex VARCHAR(20) NOT NULL,
    price DECIMAL(20, 8) NOT NULL,
    fee DECIMAL(10, 8) NOT NULL,
    estimated_output DECIMAL(20, 8) NOT NULL,
    price_impact DECIMAL(5, 4) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dex_quotes_order_id ON dex_quotes(order_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
