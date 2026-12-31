# Announcements

## Goal

The office tells everyone what they should know, such as a floor that is closed, for as long as it matters.

## Scope

- **In:** publishing an announcement, listing the current ones, an end after which one is not shown
- **Out:** changing or removing an announcement, publishing one for later, who wrote it, roles: who may publish, telling anyone by email

## Contracts

- An announcement is `{ "id": 1, "title": "Lift", "text": "Out of order.", "publishedAt": "2027-01-04T07:00:00.000Z", "expiresAt": null }`.
- `POST /announcements` with `title`, `text` and optionally `expiresAt` → 201 with the announcement.
- `GET /announcements` → 200 with `{ "announcements": [ ... ] }`: those that have not expired, the newest first.
- `title`: 1 to 100 characters; `text`: 1 to 2000 characters. Both after spaces at their ends are taken off, and kept that way.
- `expiresAt`: a date and time as `YYYY-MM-DDTHH:MM:SS`, optionally with parts of a second, followed by `Z` or an offset such as `+03:00`; or `null`, as when it is not sent. The answer has it in UTC, in the form above.
- Wrong input → 400 with `{ "error": "<text>" }`.

## Edge cases and errors

- Of two published at the same moment, the one with the higher id is first.
- `expiresAt` must be later than the moment of publishing.
- At `expiresAt` the announcement is not listed any more.
- An unknown field: 400.

## Assumptions

- Whoever can reach the API may publish, also once there are accounts: they are built at the same time as this, and the product has no administrators.
- Expired announcements stay in the database; nothing shows them.

## Acceptance criteria

### `AC-01` Announcements are listed, the newest first

- **Unit:** `publishing`
- **Check:** `test`
- **Tests:** `test/acceptance/announcements/publish.test.ts`
- **Example:** Lift at 07:00, then Party and Heating both at 08:00 are listed as Heating, Party, Lift, also after a restart

**Given** the app runs on a new database file, where the list is empty

**When** a client publishes one announcement, two more an hour later, and the app is restarted

**Then** each POST answers 201 with the announcement and the time it was published

**And** the list has them, the newest first, before and after the restart

### `AC-02` Wrong input publishes nothing

- **Unit:** `publishing`
- **Check:** `test`
- **Tests:** `test/acceptance/announcements/wrong-announcement.test.ts`
- **Example:** no text, a title of spaces or 101 characters, a text of 2001 characters and an unknown field each give 400, and the list stays empty

**Given** no announcement

**When** a client sends one with a field missing or wrong

**Then** the answer is 400 with an `error` text

**And** the list is still empty

### `AC-03` An announcement is listed until it expires

- **Unit:** `expiry`
- **Check:** `test`
- **Tests:** `test/acceptance/announcements/expires.test.ts`
- **Example:** published at 07:00 with an end at 09:00, it is listed at 08:59:59.999 and not at 09:00; one without an end is still listed a year later

**Given** one announcement with an end and one without

**When** the end comes

**Then** the first is listed until a millisecond before, and not from then on

**And** the other stays, with `expiresAt` `null`

### `AC-04` The end may have any offset

- **Unit:** `expiry`
- **Check:** `test`
- **Tests:** `test/acceptance/announcements/offset.test.ts`
- **Example:** `2027-01-04T12:00:00+03:00` is answered as `2027-01-04T09:00:00.000Z` and expires then

**Given** it is 07:00 UTC

**When** a client publishes an announcement whose end is 12:00 at `+03:00`

**Then** the answer and the list have the end as 09:00 UTC, and it expires at that moment

### `AC-05` An end that is not later than now is refused

- **Unit:** `expiry`
- **Check:** `test`
- **Tests:** `test/acceptance/announcements/wrong-end.test.ts`
- **Example:** at 07:00 UTC, `07:00Z`, `09:30+03:00`, `2027-01-05`, `2027-02-30T10:00:00Z`, a time without an offset or without seconds, and a number each give 400

**Given** it is 07:00 UTC

**When** a client sends an end that has come already, or one that is not a date and time as the contract has it

**Then** the answer is 400 with an `error` text, and nothing is published
