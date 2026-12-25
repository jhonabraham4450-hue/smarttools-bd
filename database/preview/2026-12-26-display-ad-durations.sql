-- Preview-only display ad package duration metadata.
CREATE TABLE IF NOT EXISTS display_ad_durations (
  ad_id INTEGER PRIMARY KEY REFERENCES display_ads(id) ON DELETE CASCADE,
  duration_days INTEGER NOT NULL DEFAULT 0 CHECK (duration_days IN (0,7,15,30)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
