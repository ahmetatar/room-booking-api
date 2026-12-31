# Decisions: authentication

- **An email address is one that HTML's email field accepts, with a dot in its domain** (`z.regexes.html5Email`). Reason: a known definition that allows the characters real addresses have, and a public address always has a dot. An internationalized domain is written as `xn--`. Rejected: zod's default `z.email()`, which refuses valid addresses such as one with `!` or an `xn--` top-level domain.
- **A name or a new password with half of a surrogate pair is refused.** Reason: it is no character; the database and scrypt would replace it, so different inputs would become the same. Rejected: keeping it changed.
- **A password is stored as one text, `scrypt$N$r$p$salt$key`** (16 random bytes of salt, a key of 64 bytes, Node's default cost). Reason: a later cost can be higher while old hashes can still be checked. Rejected: columns for salt and key with the cost only in the code.
