-- SmartTools BD Marketplace Orders / Checkout
-- Run once in Cloudflare D1 Console for smarttools-bd-db.

CREATE TABLE IF NOT EXISTS marketplace_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  buyer_id INTEGER NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('online','cod')),
  online_method TEXT,
  transaction_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'not_required'
    CHECK (payment_status IN ('not_required','pending','approved','rejected')),
  subtotal REAL NOT NULL DEFAULT 0,
  delivery_charge REAL NOT NULL DEFAULT 0,
  commission_rate REAL NOT NULL DEFAULT 7,
  commission_total REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','processing','shipped','delivered','cancelled')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
  item_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (item_status IN ('pending','accepted','processing','shipped','delivered','cancelled')),
  seller_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_marketplace_orders_buyer
  ON marketplace_orders(buyer_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_orders_status
  ON marketplace_orders(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_order_items_seller
  ON marketplace_order_items(seller_id, order_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_order_items_order
  ON marketplace_order_items(order_id);
