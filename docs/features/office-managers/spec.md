# Office managers

## Goal

Some users look after the office. The product knows who they are, so that what concerns everyone is theirs to decide.

## Scope

- **In:** who is an office manager at first, seeing the managers, appointing one, removing one
- **Out:** limiting the settings, the rooms or the announcements to managers, other roles, rights for a single room, telling a user that they were appointed, a history of who appointed whom

## Units

- `first-manager` the product has a manager from its first account on, and managers see who the managers are
- `appointing` a manager appoints and removes managers, and one always remains

## Contracts

- The first account of the product is an office manager as soon as it is created. Accounts created later are not, until a manager appoints them.
- When the product already has accounts on the day it gets this feature, the one with the lowest `id` is the manager.
- Every request here must come from a manager. Without a session that holds → 401; signed in and not a manager → 403.
- `GET /managers` → 200 with `{ "managers": [ { "id": 1, "email": "ada@example.com", "name": "Ada" } ] }`: every manager in the form `POST /users` gives, by `id`.
- `POST /managers` with `email` → 201 with the user of that account, who is a manager from then on. No account with that email → 404; a manager already → 409.
- `DELETE /managers/:id`, with the `id` of the user → 204 without a body; that user is no manager from then on. The account and its sessions stay.
- Removing the only manager → 409. Managers may remove themselves when another one remains.
- Wrong input → 400. Every error is `{ "error": "<text>" }`.
- Other modules ask this one whether a user is a manager. There is one place that decides it, with its 401 and 403.

## Edge cases and errors

- Being appointed or removed counts from the next request on, also in sessions that are there already.
- The first account gets no second chance: once removed, it is a manager again only when one appoints it, also after a restart.
- When the first accounts are created at the same time, exactly one of them is a manager.
- When managers are removed at the same time, one remains.
- `email` is compared as accounts keep it: without spaces at its ends and in lower case. A text that could not be an email has no account: 404. 400 is for one that is missing or not a text, and for an unknown field.
- An `id` that is no manager's, whether or not it is a user's: 404. An id in a path is decimal digits only; anything else is a 404.

## Assumptions

- Whoever installs the product creates the first account.
- The answers of `POST /users` and `GET /me` stay as they are; they do not say who is a manager.
- `settings`, `rooms` and `announcements` stay open to everyone, as their specs have it.
- When several things are wrong with a request, any of their answers is right, with one exception: 401 goes before 403, and both before all others but those for a request that cannot be read (see `architecture.md`).

## Acceptance criteria

### `AC-01` The first account is a manager, the next ones are not

- **Unit:** `first-manager`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/first-account.test.ts`
- **Example:** Ada signs up first and Bob second: GET /managers gives Ada a list with only her, Bob 403 and a client without a session 401, also after a restart

**Given** a new product, on a database file

**When** two users create accounts one after the other and ask for the managers, before and after a restart

**Then** the first gets 200 with exactly their own account, as the contract has it

**And** the second gets 403, and a client without a session that holds 401

### `AC-02` A product that has accounts already gets its oldest as the manager

- **Unit:** `first-manager`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/accounts-before.test.ts`
- **Example:** a database from before this feature has Ada with id 3 and Bob with id 7: Ada is the only manager, and Cem, who signs up now, is none

**Given** a database with two accounts, made by the product as it was before this feature

**When** the product starts on it, and another user creates an account

**Then** the account with the lowest id is the only manager

### `AC-03` Of first accounts at once, one is the manager

- **Unit:** `first-manager`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/first-at-once.test.ts`
- **Example:** eight sign-ups at once on a new database: one of the eight gets 200 for GET /managers, with only themselves, and seven get 403

**Given** a new product

**When** eight users create their accounts at once

**Then** all eight have an account, and exactly one of them is a manager

### `AC-04` A manager appoints another

- **Unit:** `appointing`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/appoint.test.ts`
- **Example:** Ada appoints ` BOB@Example.com `: 201 with Bob's account, Bob's session from before can list both, by id, and Bob can appoint Cem, also after a restart

**Given** a manager and two other users who are signed in, on a database file

**When** the manager appoints one of them, who then appoints the other, and the app is restarted

**Then** each answer is 201 with the account of the one appointed

**And** the ones appointed are managers in the sessions they had, and all three are listed by `id`, before and after the restart

### `AC-05` Only a manager appoints or removes

- **Unit:** `appointing`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/only-managers.test.ts`
- **Example:** Bob, who is no manager, gets 403 for appointing himself, for removing Ada, for `{}` and for id 9999; without a session each is 401; Ada is still the only manager

**Given** a manager and a user who is none

**When** that user, and then a client without a session that holds, appoints and removes managers, also with wrong input

**Then** the user gets 403 and the client 401 for every request

**And** the managers are the same as before

### `AC-06` Whom a manager cannot appoint

- **Unit:** `appointing`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/wrong-appointment.test.ts`
- **Example:** `nobody@example.com` and `bob` give 404, Ada's own email 409, and a missing email, the number 2 and an unknown field 400

**Given** a manager and another user

**When** the manager appoints with an email that has no account, one of a manager, and with input the contract does not allow

**Then** the answers are 404, 409 and 400, each with an `error` text

**And** the managers are the same as before

### `AC-07` A manager who was removed is none any more

- **Unit:** `appointing`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/remove.test.ts`
- **Example:** Bob removes Ada, the first account: 204, then Ada gets 403 for GET /managers and 200 for GET /me, also after a restart and after Cem signs up; removing her again, a user who is no manager, id 9999 and `abc` give 404

**Given** two managers, one of them the first account, on a database file

**When** the other removes the first account, and the app is restarted

**Then** the answer is 204, and the one removed gets 403 in the session they had, before and after the restart, and is still signed in

**And** removing someone who is no manager is 404

**And** a manager can appoint them again

### `AC-08` One manager always remains

- **Unit:** `appointing`
- **Check:** `test`
- **Tests:** `test/acceptance/office-managers/last-manager.test.ts`
- **Example:** Ada alone gets 409 for removing herself; when Ada and Bob each remove themselves at once, one gets 204 and the other 409, ten times in turn

**Given** a product with one manager, and later with two

**When** the only one removes themselves, and when the two remove themselves at once

**Then** the only one gets 409 and stays a manager

**And** of the two, one gets 204 and the other 409 and stays a manager, each time it is tried
