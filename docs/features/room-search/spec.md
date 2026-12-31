# Find a room

## Goal

Someone who needs a room for eight people with a screen sees only the rooms that fit, the best first.

## Scope

- **In:** filters and orders of the list of rooms
- **Out:** searching by name, which rooms are free at a time, pages

## Contracts

- `GET /rooms` takes the query parameters `minCapacity`, `equipment` and `sort`, in any combination. The answer has the form it has without them.
- `minCapacity`: a whole number of 1 or more, as decimal digits only, however many. The list has the rooms with that capacity or more.
- `equipment`: one or more of `phone`, `screen`, `video`, `whiteboard`, with commas between them. The list has the rooms with all of them.
- `sort`: `name`, `-name`, `capacity` or `-capacity`; a `-` means from the highest to the lowest. Without it the order is `name`.
- A wrong value → 400 with `{ "error": "<text>" }`.

## Edge cases and errors

- Rooms of the same capacity are by name, from the lowest to the highest, for `-capacity` too.
- "By name" is the order `GET /rooms` already has.
- No room fits: 200 with an empty list. This holds for a `minCapacity` above what a room can have, too.
- A parameter without a value, or one that is there twice: 400.
- A thing named twice in `equipment` counts once.
- Other parameters are ignored, as before.

## Acceptance criteria

### `AC-01` Only rooms that are large enough are listed

- **Unit:** `filtering`
- **Check:** `test`
- **Tests:** `test/acceptance/room-search/min-capacity.test.ts`
- **Example:** of rooms for 4, 8 and 12, `minCapacity=8` gives those for 8 and 12, and `minCapacity=501` and a number of 20 digits none

**Given** rooms for 4, 8 and 12 people

**When** a client lists them with `minCapacity`

**Then** the answer is 200 with the rooms of that capacity or more, by name

### `AC-02` Only rooms with all the equipment are listed

- **Unit:** `filtering`
- **Check:** `test`
- **Tests:** `test/acceptance/room-search/equipment.test.ts`
- **Example:** `equipment=screen,phone` gives the room with phone, screen and video, not those with only one of the two; `equipment=screen,screen` is the same as `screen`

**Given** rooms with different equipment

**When** a client lists them with `equipment`

**Then** the answer is 200 with the rooms that have every one of the named things, in whatever order they were named

### `AC-03` Both filters hold together, whatever the rooms are

- **Unit:** `filtering`
- **Check:** `property`
- **Tests:** `test/acceptance/room-search/filters-together.test.ts`
- **Inputs:** 0 to 12 rooms with a capacity from 1 to 20 and any equipment; a `minCapacity` from 1 to 22 and 1 to 4 things, each filter there or not
- **Example:** `minCapacity=8&equipment=screen` gives the rooms for 8 or more that have a screen, and leaves out the others

**Given** any rooms

**When** a client lists them with any of the two filters

**Then** the list has exactly the rooms that meet every filter, each once, by name

### `AC-04` A wrong filter is refused

- **Unit:** `filtering`
- **Check:** `test`
- **Tests:** `test/acceptance/room-search/wrong-filters.test.ts`
- **Example:** `minCapacity=0`, `minCapacity=2.5`, `minCapacity=0x1`, `minCapacity=`, `equipment=sofa`, `equipment=screen,` and `minCapacity=2&minCapacity=3` each give 400

**Given** one room

**When** a client lists the rooms with a value the contract does not allow

**Then** the answer is 400 with an `error` text

### `AC-05` The list can be ordered by capacity or name

- **Unit:** `sorting`
- **Check:** `test`
- **Tests:** `test/acceptance/room-search/sort.test.ts`
- **Example:** with Fuji 8, ararat 8, Everest 4 and Zugspitze 12, `-capacity` gives Zugspitze, ararat, Fuji, Everest

**Given** four rooms, two of them of the same capacity

**When** a client lists them with each value of `sort`

**Then** they are in that order, and those of the same capacity are by name

### `AC-06` Order and filters go together

- **Unit:** `sorting`
- **Check:** `test`
- **Tests:** `test/acceptance/room-search/sort-filtered.test.ts`
- **Example:** `minCapacity=8&sort=-capacity` gives Zugspitze, ararat, Fuji; `sort=size`, `sort=` and `sort=name&sort=capacity` give 400

**Given** the same four rooms

**When** a client sends `sort` with a filter, and then a wrong `sort`

**Then** the first answer has the rooms that fit, in that order

**And** the others are 400 with an `error` text
