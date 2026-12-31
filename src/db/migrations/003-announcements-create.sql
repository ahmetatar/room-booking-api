CREATE TABLE announcements (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  -- Both in UTC as toISOString() writes it, so that they compare as times.
  published_at TEXT NOT NULL,
  expires_at TEXT
) STRICT;
