CREATE TABLE rooms (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  -- The name in lower case as JavaScript gives it: SQLite's own lower() and NOCASE know ASCII only.
  name_key TEXT NOT NULL UNIQUE,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  -- A JSON array, each word once and in alphabetical order.
  equipment TEXT NOT NULL
) STRICT;
