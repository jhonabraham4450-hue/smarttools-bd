-- Preview-only Marketplace Ad duration and expiry.
-- Existing ads remain unchanged; new ads receive a user-selected duration.
CREATE TABLE IF NOT EXISTS marketplace_ad_durations (
  ad_id INTEGER PRIMARY KEY REFERENCES ads(id) ON DELETE CASCADE,
  duration_days INTEGER NOT NULL CHECK (duration_days IN (7,15,30,60)),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_marketplace_ad_durations_expiry
  ON marketplace_ad_durations(expires_at);
