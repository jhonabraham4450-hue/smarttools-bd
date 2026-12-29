-- Preview only: per-tool Premium pay-per-use pricing.
CREATE TABLE IF NOT EXISTS premium_tool_prices (
  tool_key TEXT PRIMARY KEY,
  amount REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_premium_tool_prices_enabled ON premium_tool_prices(enabled);
