# Decisions

## The order of the hours is held by the database

- **Decision:** one `settings` row with `CHECK (opens_at < closes_at)`; a PATCH is one UPDATE, and the failed check is answered with 400.
- **Reason:** the rule then also holds when two requests change one time each at the same moment, as the quality policy asks.
- **Rejected:** reading the row and comparing in TypeScript before the write.
