-- Preview-only display ad targeting controls.
-- Applied only to smarttools-bd-cms-preview D1.
ALTER TABLE display_ads ADD COLUMN target_page TEXT NOT NULL DEFAULT 'all';
ALTER TABLE display_ads ADD COLUMN device_target TEXT NOT NULL DEFAULT 'all';
ALTER TABLE display_ads ADD COLUMN frequency_cap INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_display_ads_targeting ON display_ads(target_page, device_target, is_active);
