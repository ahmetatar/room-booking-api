# Decisions

## The database makes the first account a manager

- **Decision:** a trigger on `users`, in the migration of this feature, makes an account a manager when it is the only one there is.
- **Reason:** it is part of the statement that adds the account, so it holds for first accounts at the same time, and accounts are never removed.
- **Rejected:** a count in TypeScript before or after the insert; requests at the same time could pass it, and the authentication module would have to know about managers.
