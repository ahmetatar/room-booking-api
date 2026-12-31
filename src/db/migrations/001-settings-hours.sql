-- One row for the whole office. 'HH:MM' texts compare as times, so the database keeps them in order.
CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  opens_at TEXT NOT NULL,
  closes_at TEXT NOT NULL,
  CONSTRAINT closes_after_opens CHECK (opens_at < closes_at)
) STRICT;

INSERT INTO settings (id, opens_at, closes_at) VALUES (1, '08:00', '18:00');
