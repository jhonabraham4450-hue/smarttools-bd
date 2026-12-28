-- SmartTools BD Jobs & Skills Hub: Preview-only News Management
-- Run this SQL in the smarttools-bd-cms-preview D1 database.
CREATE TABLE IF NOT EXISTS career_news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'জাতীয়',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','hidden')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_career_news_status_date
  ON career_news(status, published_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_career_news_expiry
  ON career_news(expires_at);
