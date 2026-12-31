# Decisions

- "Spaces at both ends" means what JavaScript's `trim()` takes off, tabs and line breaks too. Reason: a name that differs only in an invisible end would look taken twice. Rejected: taking off only U+0020.
- A name with half of a surrogate pair is a 400. Reason: it is no character, and SQLite could not keep it as sent. Rejected: storing a replacement character in its place.
- The name is read from the database as bytes. Reason: `node:sqlite` can cut a text short at U+0000. Rejected: refusing control characters, which the spec does not.
- The key that names are compared by changed without a new migration; rooms added by an earlier build of this branch keep their old key. Reason: rooms was never merged, so no database in use has such rows. Rejected: a migration that computes the keys again, which SQL alone cannot do.
