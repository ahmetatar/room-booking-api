# Decisions

- "Spaces at both ends" means what JavaScript's `trim()` takes off, tabs and line breaks too. Reason: a name that differs only in an invisible end would look taken twice. Rejected: taking off only U+0020.
- A name with half of a surrogate pair is a 400. Reason: it is no character, and SQLite could not keep it as sent. Rejected: storing a replacement character in its place.
- The name is read from the database as bytes. Reason: `node:sqlite` can cut a text short at U+0000. Rejected: refusing control characters, which the spec does not.
- The name in lower case is stored in its own unique column. Reason: the database has to hold the rule for requests at the same time, and SQLite's `lower()` knows ASCII only. Rejected: looking for the name before the insert.
