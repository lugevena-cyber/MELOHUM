CREATE TABLE announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  published_at INTEGER NOT NULL,
  withdrawn_at INTEGER
);
--> statement-breakpoint
CREATE INDEX announcements_published ON announcements(withdrawn_at, id DESC);
--> statement-breakpoint
CREATE TABLE api_usage_daily (
  day TEXT NOT NULL,
  feature TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  failures INTEGER NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  token_reports INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, feature)
);
