# Architecture

## Checks

- **Base:** `main`
- **Prepare:** `npm ci`
- **Build:** `npm run typecheck`
- **Lint:** `npm run lint`
- **Unit tests:** `npm test`
- **Test roots:** `test/acceptance`, `test/helpers`, `test/run-ac.ts`
- **One test file:** `node test/run-ac.ts {path}`
- **Many test files:** `node test/run-ac.ts {paths}`

## Product

An HTTP API on Node with no UI. Node runs the TypeScript as it is, so there is no build step. The data is in one SQLite file.

- Install: `npm ci`, once in a fresh checkout.
- Start: `PORT=4000 DATABASE_PATH=/tmp/rooms-check/rooms.db npm start`. The folder is made when it is missing; every variable is in `.env.example`.
- Ready: `curl -fsS localhost:4000/health` answers 200.
- Use: `curl -i` against `http://localhost:4000`.
- Restart: stop it and start it again with the same `DATABASE_PATH`; the data is still there.
- Stop: SIGTERM or Ctrl-C to the `npm start` process. Remove the folder of `DATABASE_PATH` afterwards.
- There is no seed data and no other service.

Layout:

- `src/app.ts` builds the app without listening, `src/server.ts` starts it, `src/config.ts` reads the environment.
- `src/modules/<name>/routes.ts` has a module's routes and the validation of their input. Its default export gets the database and the clock and returns a router. The app finds it by its place: there is no list to add it to.
- `src/modules/<name>/service.ts` has the logic and its SQL.
- `src/db/migrations/<number>-<feature>-<what>.sql` has the changes to the schema, run by name, each once. A new one takes the number after the highest there is; two features may take the same number.
- `src/shared/` has what more than one module uses. `HttpError` there gives an error answer.
- `test/unit/` has the unit tests. They may use `test/helpers`.
- `test/acceptance/<feature>/<name>.test.ts` has the AC tests, which no gate runs.

What the cloud cannot do here: nothing known.

## Quality policy

- Input is checked with zod in `routes.ts`, before the logic runs.
- A `service.ts` uses nothing from Express.
- Every value in an SQL statement is a parameter, never put together with the text of the statement.
- A rule about the data that must hold for requests at the same time is held by the database (a constraint or a transaction), not by a check in TypeScript before a write.
- A migration that was merged is never changed.
- The time comes from the `now` a module is given, never from `Date.now()`, `new Date()` without a value, or SQLite.
- Every error answer is `{ "error": "<text>" }`, and never shows a stack trace or SQL.
- No new package without a need that Node cannot meet; the reason is in the feature's `decisions.md`. Never an ORM, a bundler, ts-node or another test runner.
