CREATE TABLE rooms (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  -- What names are compared by, made in service.ts: SQLite's own lower() and NOCASE know ASCII only.
  name_key TEXT NOT NULL UNIQUE,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  -- A JSON array, each word once and in alphabetical order.
  equipment TEXT NOT NULL
) STRICT;
