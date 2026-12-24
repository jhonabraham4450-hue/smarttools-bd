-- SmartTools BD: ad expiry and admin removal migration
-- Run ONCE on the D1 database attached to the live Worker.
-- Take a D1 backup before applying this migration.
-- Existing approved ads receive a 7-day grace period from migration time.

ALTER TABLE ads ADD COLUMN duration_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE ads ADD COLUMN expires_at TEXT;
ALTER TABLE ads ADD COLUMN removal_reason TEXT;
ALTER TABLE ads ADD COLUMN removed_at TEXT;
ALTER TABLE ads ADD COLUMN removed_by INTEGER;

CREATE INDEX IF NOT EXISTS idx_ads_status_expiry
  ON ads(status, expires_at);

UPDATE ads
SET expires_at = datetime('now', '+7 days')
WHERE status = 'approved'
  AND expires_at IS NULL;
