-- SmartTools BD Premium payments and subscriptions.
-- PREVIEW ONLY: apply to smarttools-bd-cms-preview.
-- Additive migration: does not alter users, existing payments, ads, or orders.

CREATE TABLE IF NOT EXISTS premium_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  plan_key TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'BDT',
  gateway TEXT NOT NULL DEFAULT 'sslcommerz',
  transaction_id TEXT NOT NULL UNIQUE,
  session_key TEXT,
  validation_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending','paid','failed','cancelled','review','rejected')),
  risk_level INTEGER NOT NULL DEFAULT 0,
  activation_status TEXT NOT NULL DEFAULT 'inactive'
    CHECK (activation_status IN ('inactive','active','expired','suspended')),
  admin_note TEXT,
  frontend_url TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_preview_premium_orders_user
  ON premium_orders(user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_preview_premium_orders_status
  ON premium_orders(payment_status, id DESC);

CREATE TABLE IF NOT EXISTS premium_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  plan_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','expired','suspended','cancelled')),
  starts_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT,
  source_order_id INTEGER,
  activation_source TEXT NOT NULL DEFAULT 'gateway'
    CHECK (activation_source IN ('gateway','admin')),
  activated_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_preview_premium_subscriptions_user
  ON premium_subscriptions(user_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_preview_premium_subscriptions_expiry
  ON premium_subscriptions(status, expires_at);

CREATE TABLE IF NOT EXISTS premium_tool_purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  tool_key TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  order_id INTEGER,
  status TEXT NOT NULL DEFAULT 'paid'
    CHECK (status IN ('pending','paid','failed','refunded')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_preview_premium_tool_purchases_user
  ON premium_tool_purchases(user_id, tool_key, id DESC);


-- Preview-only gateway and plan pricing settings.
CREATE TABLE IF NOT EXISTS premium_gateway_settings (
  gateway TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  payment_number TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO premium_gateway_settings (gateway,enabled,is_primary)
VALUES ('sslcommerz',1,1),('bkash',0,0),('nagad',0,0),('rocket',0,0);

CREATE TABLE IF NOT EXISTS premium_plan_prices (
  plan_key TEXT PRIMARY KEY CHECK (plan_key IN ('premium','monthly')),
  amount REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO premium_plan_prices (plan_key,amount)
VALUES ('premium',0),('monthly',0);
