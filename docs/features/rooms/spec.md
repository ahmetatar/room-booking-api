# Rooms

## Goal

The office keeps a list of its meeting rooms, which people look through and later book from.

## Scope

- **In:** adding a room, reading one room, listing all rooms
- **Out:** changing or removing a room, filters and other orders of the list, roles: who may add a room

## Contracts

- A room is `{ "id": 1, "name": "Fuji", "capacity": 8, "equipment": ["screen", "whiteboard"] }`. `id` is a whole number the product gives.
- `POST /rooms` with `name`, `capacity` and optionally `equipment` → 201 with the room.
- `GET /rooms/:id` → 200 with the room, or 404.
- `GET /rooms` → 200 with `{ "rooms": [ ... ] }`, every room, by name.
- `name`: 1 to 60 characters after spaces at both ends are taken off, and kept that way.
- `capacity`: a whole number from 1 to 500.
- `equipment`: any of `phone`, `screen`, `video`, `whiteboard`. The answer has each once, in alphabetical order; `[]` when it was not sent.
- Wrong input → 400, a name that is taken → 409, each with `{ "error": "<text>" }`.

## Edge cases and errors

- Two names are the same when they are equal in lower case, as JavaScript's `toLowerCase()` gives it. This holds for every alphabet: `Öykü` and `ÖYKÜ` are the same name.
- "By name" compares the names in lower case with JavaScript's `<`.
- An id in a path is decimal digits only. Anything else, such as `1e0`, `0x1` or `1.5`, is a 404, as for an unknown one.
- Query parameters of `GET /rooms` are ignored.
- An unknown field, or an unknown word in `equipment`: 400.

## Assumptions

- Whoever can reach the API may add a room, also once there are accounts: the product has no administrators.
- The list has no pages: an office has some dozens of rooms.

## Acceptance criteria

### `AC-01` A room that was added can be read

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/rooms/add-room.test.ts`
- **Example:** ` Fuji ` for 8 with `["whiteboard", "screen", "screen"]` is read as `Fuji`, 8, `["screen", "whiteboard"]`, also after a restart; without equipment it has `[]`

**Given** the app runs on a database file

**When** a client adds a room and reads it by the id it was given, before and after a restart

**Then** POST answers 201, and both reads 200, with the same room as the contract has it

### `AC-02` Wrong input adds no room

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/rooms/wrong-room.test.ts`
- **Example:** a name of spaces or 61 characters, a capacity of 0, 501, 2.5 or `"8"`, equipment `["sofa"]` and an unknown field each give 400; the name is free afterwards

**Given** no room is there

**When** a client sends a room with one field missing or wrong

**Then** the answer is 400 with an `error` text

**And** a right room with the same name can be added afterwards

### `AC-03` A name can be taken once

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/rooms/name-taken.test.ts`
- **Example:** after `Öykü`, both `ÖYKÜ` and ` öykü ` give 409, and `Öykü 2` gives 201

**Given** a room called `Öykü`

**When** a client adds a room whose name differs only in case or in spaces at its ends

**Then** the answer is 409 with an `error` text

**And** another name is accepted

### `AC-04` An unknown room is a 404

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/rooms/unknown-room.test.ts`
- **Example:** with only room 1 there, `/rooms/1` gives 200; `/rooms/2`, `/rooms/abc`, `/rooms/1.5`, `/rooms/1e0`, `/rooms/0x1` and `/rooms/%201` give 404

**Given** one room

**When** a client reads it, and then an id that no room has

**Then** the first answer is 200 and the others are 404 with an `error` text

### `AC-05` One name sent many times at once gives one room

- **Unit:** `registration`
- **Check:** `evaluator`
- **Example:** ten requests for `Fuji` at the same time give one 201 and nine 409

**Given** no room is called `Fuji`

**When** ten clients add a room called `Fuji` at the same time

**Then** one answer is 201 and the others are 409

### `AC-06` The list has every room, by name

- **Unit:** `listing`
- **Check:** `test`
- **Tests:** `test/acceptance/rooms/list-rooms.test.ts`
- **Example:** `everest`, `Ararat`, `Zugspitze`, `Öykü`, `Fuji` are listed as Ararat, everest, Fuji, Zugspitze, Öykü; with no room the list is `[]`

**Given** no room, and then five rooms that were added in another order

**When** a client sends GET /rooms

**Then** the answer is 200 with an empty list at first

**And** then with all five, whole, by name without regard to case
