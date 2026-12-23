-- SmartTools BD: advertisement expiry and admin removal audit fields
-- Run ONCE against the TEST D1 database before testing the updated Worker.
ALTER TABLE ads ADD COLUMN duration_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE ads ADD COLUMN expires_at TEXT;
ALTER TABLE ads ADD COLUMN removal_reason TEXT;
ALTER TABLE ads ADD COLUMN removed_at TEXT;
ALTER TABLE ads ADD COLUMN removed_by INTEGER;
CREATE INDEX IF NOT EXISTS idx_ads_status_expiry ON ads(status, expires_at);

-- Existing approved ads receive a seven-day grace period after this migration.
UPDATE ads SET expires_at = datetime('now', '+7 days') WHERE status = 'approved' AND expires_at IS NULL;
