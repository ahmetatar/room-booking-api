# Book a room

## Goal

A signed-in user books a room for a time, and can rely on having it alone.

## Scope

- **In:** booking a room, seeing one's own bookings, cancelling one
- **Out:** changing a booking, repeated bookings, inviting others, seeing when a room is taken or by whom, limits on how much one user books

## Contracts

- A booking is `{ "id": 1, "roomId": 1, "userId": 1, "startsAt": "2027-01-05T08:00:00.000Z", "endsAt": "2027-01-05T09:00:00.000Z" }`.
- Every request here must be signed in, as `Authorization: Bearer <token>` of `POST /sessions`. Otherwise → 401.
- `POST /bookings` with `roomId`, `startsAt` and `endsAt` → 201 with the booking.
- `GET /bookings` → 200 with `{ "bookings": [ ... ] }`: the signed-in user's own that are not cancelled, past ones too, by `startsAt`, then by `id`.
- `DELETE /bookings/:id` → 204 without a body; the booking is cancelled.
- The id of a booking is never given again, also not after it was cancelled.
- `startsAt` and `endsAt`: a date and time as `YYYY-MM-DDTHH:MM:SS`, optionally with parts of a second, followed by `Z` or an offset such as `+03:00`. Answers have them in UTC, in the form above.
- Wrong input → 400, an unknown room → 404, a time that is taken → 409, each with `{ "error": "<text>" }`.

## Edge cases and errors

- A booking is for whole minutes: seconds other than 0 give 400.
- `endsAt` is later than `startsAt`, and `startsAt` is not before the minute that is running: at 09:00:30 a booking may start at 09:00, not at 08:59.
- A booking is within the opening hours of `GET /settings` on one day, both as local times in the office's time zone on that date. It may start at `opensAt` and end at `closesAt`. When the office closes at `24:00`, it may end at midnight.
- Summer time counts: 08:00 in Berlin is 07:00 UTC in January and 06:00 UTC in July.
- Settings that change later leave the bookings that are there as they are.
- Two bookings of one room are in each other's way when they have a moment in common. One may start when the other ends.
- When requests for the same time come at once, one gets the room.
- A booking that has started cannot be cancelled: 409. "Started" is from `startsAt` on.
- A booking of someone else, a cancelled one and an unknown id: DELETE gives 404 for each, with the same body. This goes before the 409: whose booking it is comes first, then whether it has started.
- An id in a path is decimal digits only; anything else is a 404.
- An unknown field: 400.

## Assumptions

- A user may book several rooms for the same time, such as for two teams.
- When several things are wrong with a request, any of their answers is right, with two exceptions: 401 goes before all others but those for a request that cannot be read (see `architecture.md`), and the order for DELETE above.

## Acceptance criteria

### `AC-01` A booking is answered in UTC and is in the user's list

- **Unit:** `creation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/book.test.ts`
- **Example:** `2027-01-05T11:00:00+03:00` to `12:00+03:00` is booked as 08:00 to 09:00 UTC, and listed after a restart

**Given** a signed-in user and a room, on a database file

**When** the user books the room, and the app is restarted

**Then** the answer is 201 with the booking as the contract has it

**And** GET /bookings has it, before and after the restart

### `AC-02` Only a signed-in user can book or see bookings

- **Unit:** `creation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/signed-in.test.ts`
- **Example:** no header, a wrong token and a session that ended give 401 for POST and GET, also with a wrong body; nothing is booked

**Given** a room and a user whose session ended

**When** a client sends POST and GET /bookings without a session that holds

**Then** every answer is 401 with an `error` text, and nothing was booked

### `AC-03` A booking is within the opening hours, in the office's time zone

- **Unit:** `creation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/opening-hours.test.ts`
- **Example:** open 08:00 to 18:00 in Berlin: 07:00Z is accepted and 06:59Z refused on 5 January; 06:00Z is accepted and 05:59Z refused on 6 July; 17:00Z is the last end in January and 16:00Z in July

**Given** the office is in `Europe/Berlin`, open from 08:00 to 18:00, and later until 24:00

**When** a user books right at the opening and closing times and a minute outside them, in winter and in summer, and over two days

**Then** those within the hours of one day are 201 and the others 400

**And** with closing at 24:00 one that ends at local midnight is 201, and one that ends a minute later 400

**And** when the hours change, the bookings that are there stay

### `AC-04` Wrong input books nothing

- **Unit:** `creation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/wrong-booking.test.ts`
- **Example:** an end at or before the start, a start before the running minute, seconds of 30, a time without an offset or without seconds, a missing `roomId` and an unknown field each give 400; room 99 gives 404; at 09:00:30 a start at 09:00 is accepted and one at 08:59 is not

**Given** a signed-in user and a room

**When** the user sends a booking that the contract does not allow

**Then** the answer is 400, or 404 for a room that is not there, with an `error` text

**And** the user's list is still empty

### `AC-05` Users see only their own bookings, by start

- **Unit:** `creation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/own-bookings.test.ts`
- **Example:** Ada books Tuesday 10:00, then Tuesday 08:00, and Bob 09:00: Ada sees 08:00 and 10:00, Bob his own, and Ada still sees both on Wednesday

**Given** two users with bookings

**When** each asks for their bookings, and again when the time of them is over

**Then** each gets exactly their own, by `startsAt`

### `AC-06` A time that is taken is refused

- **Unit:** `conflicts`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/time-taken.test.ts`
- **Example:** with 10:00 to 11:00 taken, 09:30–10:30, 10:15–10:45, 09:00–12:00 and 10:00–11:00 give 409; 09:00–10:00, 11:00–12:00 and another room give 201

**Given** a booking from 10:00 to 11:00

**When** another user books the same room for a time that overlaps it, one that touches it, and another room for the same time

**Then** the overlapping ones are 409 with an `error` text, and the others 201

### `AC-07` No two bookings of a room ever overlap

- **Unit:** `conflicts`
- **Check:** `property`
- **Tests:** `test/acceptance/bookings/never-overlap.test.ts`
- **Inputs:** 1 to 12 requests for two rooms, each starting 0 to 20 quarters of an hour after 08:00 and lasting 1 to 8 quarters
- **Example:** 08:00–09:00, 08:45–09:15 and 09:00–09:30 in one room: the first and third are booked

**Given** an office that is open all day

**When** requests come one after another

**Then** each is 201 when it overlaps no booking made before it in that room, and otherwise 409

### `AC-08` Of many requests at once, one gets the room

- **Unit:** `conflicts`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/at-once.test.ts`
- **Example:** 20 requests for the same half hour give one 201 and nineteen 409, for eight times of the day in turn

**Given** a room and two signed-in users

**When** they send 20 requests for the same time at once, and do so for several times of the day

**Then** for each time one answer is 201 and the others are 409, and the two lists have one booking for each together

### `AC-09` Cancelling frees the time

- **Unit:** `cancellation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/cancel.test.ts`
- **Example:** after Ada cancels 10:00 to 11:00 her list is empty, and Bob can book it; cancelling it again gives 404, also after she has booked another time, which stays

**Given** a user's booking

**When** they cancel it

**Then** the answer is 204, their list does not have it, and another user can book the same time

**And** a second DELETE gives 404, also when the user has made a new booking in between, and that one stays

### `AC-10` Nobody can cancel someone else's booking

- **Unit:** `cancellation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/not-yours.test.ts`
- **Example:** Bob gets the same 404 for Ada's booking as for id 9999, a client without a session gets 401, and Ada still has it

**Given** a booking of Ada

**When** Bob, and then a client who is not signed in, sends DELETE for it

**Then** Bob gets 404 with the same body as for an unknown id, the client gets 401, and Ada's list still has it

### `AC-11` A booking that has started stays

- **Unit:** `cancellation`
- **Check:** `test`
- **Tests:** `test/acceptance/bookings/started.test.ts`
- **Example:** one from 10:00 can be cancelled at 09:59:59.999; another from 10:00 gives 409 at 10:00:00.000 and stays in the list; Bob gets 404 for it then, as before

**Given** two bookings of a user that start at 10:00, in two rooms

**When** the user cancels one a millisecond before 10:00 and the other at 10:00

**Then** the first answer is 204 and the second 409, and the second booking is still in the list

**And** another user gets 404 for it, not 409
