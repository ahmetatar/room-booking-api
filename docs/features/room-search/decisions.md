# Decisions

- `minCapacity` with leading zeros, such as `008`, is read as its value. Reason: the contract asks for decimal digits only and a number of 1 or more. Rejected: answering 400.
- The filters are part of the SQL that reads the rooms, with `equipment` passed as one JSON parameter. Reason: the database leaves out the rooms, and no value is put into the text of the statement. Rejected: filtering the whole list in TypeScript.
- Every query parameter of a request is read, with no limit on their number; Node's limit on the size of the request head bounds them. Reason: by default Express drops those after the first 1000, so a filter there had no effect. Rejected: answering 400 to a long query, which would refuse parameters the spec says to ignore.
- The orders of `sort` are made in TypeScript, from the list by name, with a stable sort for capacity. Reason: "by name" is the order of JavaScript's `<`, which SQLite's `ORDER BY` does not give for every name. Rejected: `ORDER BY` in the SQL.
