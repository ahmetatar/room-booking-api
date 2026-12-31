CREATE TABLE sessions (
  -- The SHA-256 hash of the token; the token itself is never stored.
  token_hash BLOB PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id),
  -- As toISOString gives it. From this moment the session does not hold.
  expires_at TEXT NOT NULL
) STRICT;
