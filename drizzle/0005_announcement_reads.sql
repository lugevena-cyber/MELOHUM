CREATE TABLE announcement_reads (
  user_id TEXT NOT NULL,
  announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, announcement_id)
);
