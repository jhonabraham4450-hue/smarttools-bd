-- Dedicated Creator Video Hub storage. Run on the Preview D1 database only.
CREATE TABLE IF NOT EXISTS creator_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Other',
  language TEXT NOT NULL DEFAULT 'বাংলা',
  media_url TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_creator_videos_published
  ON creator_videos(is_active, id DESC);
