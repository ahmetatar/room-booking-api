# Opening hours and time zone

## Goal

The office says once when it is open and where it is, and the rest of the product goes by that.

## Scope

- **In:** reading and changing the opening hours and the time zone of the whole office
- **Out:** hours of a single room or weekday, holidays, roles: who may change the settings

## Contracts

- `GET /settings` → 200 with `{ "opensAt": "08:00", "closesAt": "18:00", "timeZone": "UTC" }`. These are the values until someone changes them.
- `PATCH /settings` with any of these fields → 200 with all settings as they are now. A field that is not sent stays as it was.
- `opensAt` is `HH:MM` from `00:00` to `23:59`; `closesAt` is `HH:MM` from `00:01` to `24:00`. Both are local times in `timeZone`.
- `timeZone` is `UTC` or a name that `Intl.supportedValuesOf('timeZone')` gives, in the same spelling, such as `Europe/Istanbul`.
- Wrong input → 400 with `{ "error": "<text>" }`, and nothing is changed.

## Edge cases and errors

- `closesAt` must be later than `opensAt`. This holds for the settings after the change, also when only one of the two is sent.
- One wrong field refuses the whole request.
- A field that is not a setting: 400.
- `{}` changes nothing: 200.
- A time zone given as an offset, such as `+03:00`: 400.

## Assumptions

- The office is open the same hours every day, and never past midnight.
- Whoever can reach the API may change the settings, also once there are accounts: the product has no administrators.
- The names of time zones are those the runtime lists. For some places that is only the older one: `Asia/Calcutta`, not `Asia/Kolkata`.

## Acceptance criteria

### `AC-01` Until someone changes them, the hours are 08:00 to 18:00

- **Unit:** `opening-hours`
- **Check:** `test`
- **Tests:** `test/acceptance/settings/default-hours.test.ts`
- **Example:** on a new database, `opensAt` is `08:00` and `closesAt` is `18:00`

**Given** a new database

**When** a client sends GET /settings

**Then** the answer is 200 with `opensAt` `08:00` and `closesAt` `18:00`

### `AC-02` Changed hours stay after a restart

- **Unit:** `opening-hours`
- **Check:** `test`
- **Tests:** `test/acceptance/settings/change-hours.test.ts`
- **Example:** `{ "opensAt": "07:30", "closesAt": "24:00" }`, then `{ "closesAt": "20:15" }` gives 07:30 to 20:15, also after a restart

**Given** the app runs on a database file

**When** a client changes both hours, then only the closing time, and the app is restarted

**Then** each PATCH answers 200 with the hours as they are now

**And** GET /settings gives the last hours, before and after the restart

### `AC-03` Hours are accepted only when the office closes after it opens

- **Unit:** `opening-hours`
- **Check:** `property`
- **Tests:** `test/acceptance/settings/hours-in-order.test.ts`
- **Inputs:** two times of day from 00:00 to 23:59, sent together or one after the other
- **Example:** 08:00 to 18:00, then `{ "opensAt": "18:00" }` gives 400 and the hours stay

**Given** the office opens at 08:00 and closes at 18:00

**When** a client sends new hours, both in one request or only one of them

**Then** the answer is 200 with the new hours when the closing time is later than the opening time after the change

**And** otherwise it is 400, and GET /settings gives the hours from before

### `AC-04` A time that is not one is refused

- **Unit:** `opening-hours`
- **Check:** `test`
- **Tests:** `test/acceptance/settings/wrong-times.test.ts`
- **Example:** `8:00`, `08:60`, `24:01`, `"opensAt": "24:00"`, the number 8 and an unknown field each give 400

**Given** the settings were never changed

**When** a client sends a PATCH with a value that is not a time as the contract has it, or with an unknown field

**Then** the answer is 400 with an `error` text

**And** the hours are still 08:00 to 18:00

### `AC-05` The time zone can be changed, and is UTC until then

- **Unit:** `time-zone`
- **Check:** `test`
- **Tests:** `test/acceptance/settings/time-zone.test.ts`
- **Example:** `UTC` at first; after `{ "timeZone": "Europe/Istanbul" }` it is that, with the hours as before, also after a restart

**Given** the app runs on a new database file

**When** a client changes the time zone, and the app is restarted

**Then** the time zone was `UTC` before and is the new one afterwards

**And** the opening hours are as they were

### `AC-06` A wrong time zone refuses the whole change

- **Unit:** `time-zone`
- **Check:** `test`
- **Tests:** `test/acceptance/settings/wrong-time-zone.test.ts`
- **Example:** `{ "opensAt": "09:00", "timeZone": "Mars/Base" }` gives 400, and the office still opens at 08:00; `+03:00` and `europe/istanbul` give 400 too

**Given** the settings were never changed

**When** a client sends a time zone that is not one as the contract has it, together with a right opening time

**Then** the answer is 400

**And** no setting was changed
