CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  -- Without spaces at its ends and in lower case, so that UNIQUE gives an address one account.
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  -- scrypt$N$r$p$salt$key, made in password.ts.
  password_hash TEXT NOT NULL
) STRICT;
