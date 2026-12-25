-- Preview-only Display Ads Management System.
-- Does not modify Production D1.
CREATE TABLE IF NOT EXISTS display_ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  ad_type TEXT NOT NULL CHECK (ad_type IN ('top_banner','slider','popup','floating','in_content','sidebar','video','sponsored_tool','marketplace','special_offer')),
  media_type TEXT NOT NULL CHECK (media_type IN ('image','video')),
  media_url TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '',
  starts_at TEXT,
  ends_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  advertiser_name TEXT NOT NULL DEFAULT '',
  fee_amount REAL NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('not_required','pending','paid','rejected')),
  views INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_display_ads_active_schedule ON display_ads(is_active, payment_status, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_display_ads_type ON display_ads(ad_type, is_active);
