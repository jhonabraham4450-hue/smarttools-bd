-- SmartTools BD isolated PREVIEW database schema.
-- Apply ONLY to D1 database: smarttools-bd-cms-preview
-- Database ID: bbb0fded-5a41-4304-ad6f-046a95d5dbad
-- This file is additive and uses CREATE TABLE IF NOT EXISTS only.
-- NEVER run this against the production database.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS login_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  login_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  login_status TEXT NOT NULL DEFAULT 'success'
);
CREATE INDEX IF NOT EXISTS idx_preview_login_history_user
  ON login_history(user_id, id DESC);

CREATE TABLE IF NOT EXISTS ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price REAL,
  location TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  posting_payment_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_preview_ads_status ON ads(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_preview_ads_user ON ads(user_id, id DESC);

CREATE TABLE IF NOT EXISTS ad_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ad_id INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  public_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_preview_ad_images_ad ON ad_images(ad_id, id);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  payer_name TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL DEFAULT 0,
  purpose TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT '',
  transaction_id TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  payment_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  admin_note TEXT,
  ad_id INTEGER
);
CREATE INDEX IF NOT EXISTS idx_preview_payments_status ON payments(payment_status, id DESC);
CREATE INDEX IF NOT EXISTS idx_preview_payments_user ON payments(user_id, id DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketplace_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  buyer_id INTEGER NOT NULL DEFAULT 0,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  online_method TEXT,
  transaction_id TEXT,
  payer_name TEXT,
  payer_phone TEXT,
  payment_status TEXT NOT NULL DEFAULT 'not_required',
  subtotal REAL NOT NULL DEFAULT 0,
  delivery_charge REAL NOT NULL DEFAULT 0,
  commission_rate REAL NOT NULL DEFAULT 7,
  commission_total REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_preview_orders_buyer ON marketplace_orders(buyer_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_preview_orders_status ON marketplace_orders(status, id DESC);

CREATE TABLE IF NOT EXISTS marketplace_order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  ad_id INTEGER NOT NULL,
  seller_id INTEGER NOT NULL,
  product_title TEXT NOT NULL,
  category TEXT,
  unit_price REAL NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  line_total REAL NOT NULL,
  commission_amount REAL NOT NULL DEFAULT 0,
  seller_amount REAL NOT NULL DEFAULT 0,
  item_status TEXT NOT NULL DEFAULT 'pending',
  seller_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_preview_order_items_seller ON marketplace_order_items(seller_id, order_id);
CREATE INDEX IF NOT EXISTS idx_preview_order_items_order ON marketplace_order_items(order_id);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  page_path TEXT NOT NULL,
  item_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_preview_analytics_created ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_preview_analytics_visitor ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_preview_analytics_type_created ON analytics_events(event_type, created_at);

CREATE TABLE IF NOT EXISTS homepage_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_type TEXT NOT NULL CHECK (content_type IN ('banner','offer','ticker')),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'none',
  template_key TEXT NOT NULL DEFAULT 'gradient-purple',
  button_label TEXT NOT NULL DEFAULT '',
  button_url TEXT NOT NULL DEFAULT '',
  starts_at TEXT,
  ends_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_preview_homepage_content_active
  ON homepage_content(content_type,is_active,sort_order);
