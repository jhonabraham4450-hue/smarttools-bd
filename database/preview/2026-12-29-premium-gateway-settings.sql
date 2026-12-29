-- Preview-only Premium Gateway controls. Additive; does not modify existing user or payment data.
CREATE TABLE IF NOT EXISTS premium_gateway_settings (
  gateway TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0,1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO premium_gateway_settings (gateway,enabled) VALUES
  ('sslcommerz',1),('bkash',0),('nagad',0),('rocket',0)
ON CONFLICT(gateway) DO NOTHING;
