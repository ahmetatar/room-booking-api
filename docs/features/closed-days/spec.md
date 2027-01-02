# Closed days

## Goal

On a holiday nobody can book a room, because an office manager said that the office is closed that day.

## Scope

- **In:** closing the office for a day, seeing the closed days, opening a day again, refusing bookings on a closed day
- **Out:** weekdays on which the office is always closed, days that come back every year, half days, other hours for one day, closing a single room, cancelling the bookings that are there, telling their users

## Units

- `calendar` a manager closes days and opens them again, and everyone sees them
- `no-bookings` nobody books a room on a closed day

## Contracts

- A closed day is `{ "date": "2027-01-01", "reason": "New Year" }`.
- `GET /closed-days` → 200 with `{ "closedDays": [ ... ] }`: all of them by `date`, past ones too. Like `GET /settings`, it needs no session.
- `POST /closed-days` with `date` and `reason` → 201 with the closed day. A date that is closed already → 409, and its reason stays.
- `DELETE /closed-days/:date` → 204 without a body; the office is open that day again. A date that is not closed → 404.
- POST and DELETE are for office managers: without a session that holds → 401, signed in and not a manager → 403. The module of `office-managers` decides both.
- `date` is a date that exists, as `YYYY-MM-DD`. It may be over already.
- `reason` is 1 to 100 characters after spaces at both ends are taken off.
- `POST /bookings` for a time on a closed day → 400. The rest of its contract is as `bookings` has it.
- Wrong input → 400. Every error is `{ "error": "<text>" }`.

## Edge cases and errors

- A closed day is the whole local day in the office's time zone, from midnight to midnight. A booking that ends at the midnight it begins with is on the day before, and is not refused.
- Closed days are dates and nothing else: when the time zone of `GET /settings` changes, they keep their dates, and the next booking is judged in the new time zone.
- Bookings that are there when a day is closed stay as they are: they are listed, can be cancelled as before, and keep their time taken when the day is opened again.
- A closed day counts for every room and every user, managers too, from the next request on.
- `reason` is answered as it was sent, apart from the spaces at its ends. Text that is not valid Unicode, such as half of a surrogate pair: 400.
- What is not a date in the path of DELETE is not closed: 404.
- An unknown field: 400.

## Assumptions

- Whoever closes a day talks to those who have booked it. The product does not show a manager the bookings of others.
- When several things are wrong with a request, any of their answers is right, with one exception: 401 goes before 403, and both before all others but those for a request that cannot be read (see `architecture.md`).

## Acceptance criteria

### `AC-01` Everyone sees the days a manager closed

- **Unit:** `calendar`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/close.test.ts`
- **Example:** none at first; after Ada closes 2027-12-31, 2027-01-01 with the reason ` New Year ` and 2026-12-31, a client without a session gets the three by date, with `New Year`, also after a restart

**Given** an office manager, on a database file

**When** the manager closes days in any order, and the app is restarted

**Then** each answer is 201 with the closed day as the contract has it

**And** GET /closed-days gives them by `date` to a client without a session, before and after the restart

### `AC-02` Only a manager closes or opens a day

- **Unit:** `calendar`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/only-managers.test.ts`
- **Example:** Bob gets 403 and a client without a session 401 for closing a day, for `{}` and for opening 2027-01-01, which stays closed; once Ada has appointed Bob he can do both, and once she has removed him he gets 403 again

**Given** an office manager, a closed day and a user who is no manager

**When** the user, and a client without a session that holds, closes and opens days, also with wrong input

**Then** the user gets 403 and the client 401 for every request, and the closed days are as before

**And** the user can do both while they are a manager, and only then

### `AC-03` A wrong day is not closed

- **Unit:** `calendar`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/wrong-day.test.ts`
- **Example:** 2027-02-29, `2027-1-5`, `2027-01-05T00:00:00Z`, a reason of spaces or of 101 characters, a missing field and an unknown one give 400; 2028-02-29 and a reason of 100 emoji give 201; closing 2028-02-29 again gives 409 and its reason stays

**Given** an office manager and no closed day

**When** the manager closes a day with input the contract does not allow, and then a right one twice, with two reasons

**Then** the wrong ones are 400 with an `error` text and close nothing

**And** the right one is 201 and then 409, and keeps its first reason

### `AC-04` A manager opens a day again

- **Unit:** `calendar`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/open-again.test.ts`
- **Example:** with 2027-01-01 and 2027-01-02 closed, opening the first gives 204 and leaves the second, also after a restart; opening it again, 2027-02-30 and `abc` give 404; it can be closed again with another reason

**Given** an office manager and two closed days, on a database file

**When** the manager opens one of them, and the app is restarted

**Then** the answer is 204, and only the other is closed, before and after the restart

**And** opening a day that is not closed is 404

**And** the day can be closed again

### `AC-05` Nobody books a room on a closed day

- **Unit:** `no-bookings`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/no-bookings.test.ts`
- **Example:** with 2027-01-06 closed, Bob and the manager get 400 for 10:00 to 11:00 in each of two rooms that day and 201 for the days before and after; once it is open again the same booking is 201

**Given** two rooms, a manager, another user and a closed day

**When** both users book the rooms on that day, on the day before and on the day after

**Then** every booking on the closed day is 400 with an `error` text and is in nobody's list, and the others are 201

**And** after the manager opens the day again, it can be booked

### `AC-06` A closed day is a day of the office's time zone

- **Unit:** `no-bookings`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/local-day.test.ts`
- **Example:** in Auckland, open all day, 2027-01-06 is from 5 January 11:00Z to 6 January 11:00Z: 10:00Z–11:00Z on the 5th is 201, 11:00Z–12:00Z on the 5th and 10:00Z–11:00Z on the 6th are 400, and 11:00Z–12:00Z on the 6th is 201; in July the day begins at 12:00Z; once the office is in Los Angeles, the 6th begins at 08:00Z

**Given** an office that is open all day in `Pacific/Auckland`, with a closed day in January and one in July

**When** a user books the hours right before and after both midnights of each, and again after the office moved to `America/Los_Angeles`

**Then** the hours within the local day are 400, and those that end when it begins or begin when it ends are 201

**And** after the move the same dates are closed, in the new time zone

### `AC-07` Bookings that are there stay when a day is closed

- **Unit:** `no-bookings`
- **Check:** `test`
- **Tests:** `test/acceptance/closed-days/bookings-stay.test.ts`
- **Example:** Bob has 09:00 and 10:00 on 2027-01-06 when the day is closed: his list has both, he can cancel the one at 09:00, and after the day is opened again 10:00 is still taken and 09:00 free

**Given** a user with two bookings on a day

**When** a manager closes the day, the user cancels one of them, and the manager opens the day again

**Then** the user's list has both bookings after the day was closed, and the cancellation is 204

**And** the other booking is unchanged at the end, and its time is 409 for others
