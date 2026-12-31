# Decisions

- `minCapacity` with leading zeros, such as `008`, is read as its value. Reason: the contract asks for decimal digits only and a number of 1 or more. Rejected: answering 400.
- The filters are part of the SQL that reads the rooms, with `equipment` passed as one JSON parameter. Reason: the database leaves out the rooms, and no value is put into the text of the statement. Rejected: filtering the whole list in TypeScript.
