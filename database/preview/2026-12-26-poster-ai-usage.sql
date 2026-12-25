-- Preview-only usage counter for AI Poster Maker.
CREATE TABLE IF NOT EXISTS poster_ai_usage (
  user_id INTEGER NOT NULL,
  usage_date TEXT NOT NULL,
  generation_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, usage_date)
);
