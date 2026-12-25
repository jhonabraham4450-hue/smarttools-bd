-- Preview-only advertiser self-service and display ad package pricing.
CREATE TABLE IF NOT EXISTS display_ad_packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  package_key TEXT NOT NULL UNIQUE,
  package_name TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days IN (7,15,30)),
  price REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
  description TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO display_ad_packages (package_key,package_name,duration_days,price,description)
VALUES
 ('7-days','7 Days',7,0,'7 দিনের Display Ad Campaign'),
 ('15-days','15 Days',15,0,'15 দিনের Display Ad Campaign'),
 ('30-days','30 Days',30,0,'30 দিনের Display Ad Campaign');

CREATE TABLE IF NOT EXISTS display_advertiser_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  package_id INTEGER NOT NULL REFERENCES display_ad_packages(id),
  title TEXT NOT NULL,
  ad_type TEXT NOT NULL,
  media_type TEXT NOT NULL,
  media_url TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '',
  target_page TEXT NOT NULL DEFAULT 'all',
  device_target TEXT NOT NULL DEFAULT 'all',
  frequency_cap INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL,
  fee_amount REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT '',
  payer_number TEXT NOT NULL DEFAULT '',
  transaction_id TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'not_required' CHECK (payment_status IN ('not_required','pending','paid','rejected')),
  request_status TEXT NOT NULL DEFAULT 'pending' CHECK (request_status IN ('pending','approved','rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  display_ad_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_display_advertiser_requests_user ON display_advertiser_requests(user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_display_advertiser_requests_status ON display_advertiser_requests(request_status, payment_status, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_display_advertiser_txn_unique ON display_advertiser_requests(transaction_id) WHERE transaction_id <> '';
