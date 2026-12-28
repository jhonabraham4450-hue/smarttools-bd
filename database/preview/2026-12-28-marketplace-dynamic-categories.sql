-- Preview-only dynamic Marketplace categories.
-- Apply ONLY to D1 database: smarttools-bd-cms-preview.
-- Category records are independent from ads and never change ad publication status.
CREATE TABLE IF NOT EXISTS marketplace_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_name TEXT NOT NULL,
  parent_id INTEGER,
  level INTEGER NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 3),
  image_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(parent_id) REFERENCES marketplace_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_preview_marketplace_categories_parent
  ON marketplace_categories(parent_id, is_active, sort_order);
