# Decisions

## The database makes the first account a manager

- **Decision:** a trigger on `users`, in the migration of this feature, makes an account a manager when it is the only one there is.
- **Reason:** it is part of the statement that adds the account, so it holds for first accounts at the same time, and accounts are never removed.
- **Rejected:** a count in TypeScript before or after the insert; requests at the same time could pass it, and the authentication module would have to know about managers.

## One statement keeps the last manager

- **Decision:** a removal is a single DELETE that only takes a row while there is more than one manager.
- **Reason:** the database counts and removes at once, so one manager remains also when removals come at the same time.
- **Rejected:** counting in TypeScript before the delete, which another process could pass; a trigger, which adds a migration for a rule that only this statement needs.
