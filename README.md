# room-booking-api

An HTTP API to book meeting rooms, on Node, TypeScript and SQLite.

Its features are built with [godwit](https://github.com/ahmetatar/godwit): a person approves the plan by merging it, agents
build it, and a person merges the results. How it is built and tested is in [architecture.md](architecture.md).

## Run it

```
npm ci
PORT=4000 npm start
curl localhost:4000/health
```
