-- Preview-only display ad targeting controls.
-- Separate table keeps the original display_ads schema compatible.
CREATE TABLE IF NOT EXISTS display_ad_targeting (
  ad_id INTEGER PRIMARY KEY REFERENCES display_ads(id) ON DELETE CASCADE,
  target_page TEXT NOT NULL DEFAULT 'all' CHECK (target_page IN ('all','home','marketplace','tools')),
  device_target TEXT NOT NULL DEFAULT 'all' CHECK (device_target IN ('all','mobile','desktop')),
  frequency_cap INTEGER NOT NULL DEFAULT 0 CHECK (frequency_cap BETWEEN 0 AND 100),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_display_ad_targeting_page_device
ON display_ad_targeting(target_page, device_target);
