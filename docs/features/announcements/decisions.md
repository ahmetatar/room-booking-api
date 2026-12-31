# Decisions

- A title or a text with half of a surrogate pair is answered with 400. Reason: it is no character, and SQLite could not keep it as it was sent; rooms do the same. Rejected: storing it with a replacement character.
- An end with more than three digits of a second is cut to milliseconds, and it is the cut time that has to be later than now. Reason: the answer has milliseconds, and an end equal to the time of publishing would never be listed. Rejected: comparing the digits as sent.
- An end that in UTC falls after the year 9999, such as `9999-12-31T23:00:00-05:00`, is answered with 400. Reason: it cannot be written in the form of the answer. Rejected: answering it with a six digit year.
