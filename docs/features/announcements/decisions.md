# Decisions

- A title or a text with half of a surrogate pair is answered with 400. Reason: it is no character, and SQLite could not keep it as it was sent; rooms do the same. Rejected: storing it with a replacement character.
