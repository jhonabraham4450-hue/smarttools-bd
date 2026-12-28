-- SmartTools BD Preview only: add rich job-news fields.
ALTER TABLE career_news ADD COLUMN image_url TEXT;
ALTER TABLE career_news ADD COLUMN organization_name TEXT;
ALTER TABLE career_news ADD COLUMN details TEXT;
ALTER TABLE career_news ADD COLUMN application_url TEXT;
ALTER TABLE career_news ADD COLUMN deadline TEXT;
