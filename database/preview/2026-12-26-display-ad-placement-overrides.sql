-- Preview-only mapping for placements outside the legacy display_ads CHECK constraint.
CREATE TABLE IF NOT EXISTS display_ad_placement_overrides (
  ad_id INTEGER PRIMARY KEY REFERENCES display_ads(id) ON DELETE CASCADE,
  placement_key TEXT NOT NULL
);
