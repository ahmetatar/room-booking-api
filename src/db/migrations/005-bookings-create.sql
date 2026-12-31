CREATE TABLE bookings (
  -- AUTOINCREMENT: the id of a booking is never given again.
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL REFERENCES rooms (id),
  user_id INTEGER NOT NULL REFERENCES users (id),
  -- Both in UTC as toISOString() writes it, so that they compare as times.
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  CHECK (starts_at < ends_at)
) STRICT;
