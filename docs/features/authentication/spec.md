# Accounts and sessions

## Goal

People have an account and sign in, so that the product knows who is asking.

## Scope

- **In:** creating an account, signing in, asking who is signed in, signing out
- **Out:** forgotten or changed passwords, confirming the email address, changing or deleting an account, limits on failed sign-ins, roles, hiding from someone who signs up that an email has an account

## Contracts

- `POST /users` with `email`, `name` and `password` → 201 with `{ "id": 1, "email": "ada@example.com", "name": "Ada" }`.
- `POST /sessions` with `email` and `password` → 201 with `{ "token": "<text>", "expiresAt": "2027-01-04T19:00:00.000Z" }`, 12 hours after the sign-in.
- A request is signed in when it has the header `Authorization: Bearer <token>` of a session that has not ended.
- `GET /me` → 200 with the signed-in user, in the form `POST /users` gives.
- `DELETE /sessions/current` → 204 without a body; the session of that token has ended.
- Without a session that holds → 401. Wrong input → 400. An email that is taken → 409. Each with `{ "error": "<text>" }`.
- `email`: an email address of at most 254 characters. It is kept without spaces at its ends and in lower case.
- `name`: 1 to 60 characters after spaces at both ends are taken off. `password`: 10 to 128 characters, kept exactly as sent.
- At sign-in, any text as `email` and `password` that is not right → 401, also one that could not be an email or a password here. 400 is for a field that is missing, not a text or unknown.
- A password is stored only as its scrypt hash from `node:crypto`, at Node's default cost or more, with a random salt of at least 16 bytes of its own.
- A token is made of at least 32 random bytes from `node:crypto`. Only its SHA-256 hash is stored.
- Other modules ask this one who is signed in. There is one place that decides it.

## Edge cases and errors

- A session ends exactly 12 hours after the sign-in: at that moment it does not hold any more. Using it does not make it longer.
- A user can have several sessions at once. Signing out ends only the one used.
- A wrong password and an unknown email get the same answer.
- Of several requests at once for the same new email, one creates the account and the others get 409.
- An unknown field: 400.
- Neither a password nor a token can be read from the database file.

## Assumptions

- Anyone may create an account. Who tries an email there learns from the 409 whether it has one; hiding that would need a confirmed address.
- The API is behind HTTPS, which is not the product's work.

## Acceptance criteria

### `AC-01` A new account is answered without its password

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/create-account.test.ts`
- **Example:** ` Ada@Example.com ` and ` Ada ` give 201 with exactly an `id`, `ada@example.com` and `Ada`

**Given** no account

**When** a client creates one

**Then** the answer is 201 with `id`, `email` and `name` as the contract has them, and no other field

### `AC-02` Wrong input creates no account

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/wrong-account.test.ts`
- **Example:** the email `ada`, a name of spaces, a password of 9 or 129 characters and an unknown field each give 400; a password of 10 characters is accepted afterwards

**Given** no account

**When** a client sends an account with one field missing or wrong

**Then** the answer is 400 with an `error` text

**And** a right account with the same email can be created afterwards

### `AC-03` An email has one account

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/email-taken.test.ts`
- **Example:** after `ada@example.com`, `ADA@example.com` gives 409 and `ada2@example.com` gives 201; ten requests at once for `bob@example.com` give one 201 and nine 409

**Given** an account for `ada@example.com`

**When** a client creates another for the same address in other letters

**Then** the answer is 409

**And** another address is accepted

**And** of ten requests at once for one new address, one is 201 and the others are 409

### `AC-04` The password cannot be read from the database

- **Unit:** `registration`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/password-unreadable.test.ts`
- **Example:** two accounts with the password `correct horse battery` have no column with it, and no long value in common

**Given** the app runs on a database file

**When** two accounts with the same password are created

**Then** no table holds the password, as text or as bytes

**And** nothing of 32 bytes or more is stored for both, which would show that they share a password

### `AC-05` The right password starts a session of 12 hours

- **Unit:** `login`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/sign-in.test.ts`
- **Example:** at 07:00 UTC, `ADA@example.com` with the right password gives 201, a token, and `expiresAt` 19:00 UTC; a second sign-in gives another token

**Given** an account

**When** its user signs in twice, with the email in other letters

**Then** both answers are 201 with `expiresAt` 12 hours later

**And** the two tokens differ, have at least 43 characters, as 32 bytes need, and no table holds either of them, as text, base64 or hex

### `AC-06` A wrong password and an unknown email look the same

- **Unit:** `login`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/sign-in-refused.test.ts`
- **Example:** the right password with a space after it, and `bob@example.com`, both give 401 with the same body, and so do the password `wrong` and the email `ada`; no password gives 400

**Given** an account

**When** a client signs in with a wrong password, also a very short one, and with an email that has no account or is not one

**Then** all these answers are 401 with the same body

### `AC-07` The product knows who is signed in

- **Unit:** `session`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/who-am-i.test.ts`
- **Example:** Ada's token gives Ada, and Bob's gives Bob; no header, `Bearer x` and the token without `Bearer` give 401

**Given** two users who are signed in

**When** each sends GET /me with their token, and a client sends it without one that holds

**Then** each user gets their own account

**And** the others get 401 with an `error` text

### `AC-08` A session ends after 12 hours, used or not

- **Unit:** `session`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/session-ends.test.ts`
- **Example:** signed in at 07:00:00.000, it holds at 18:59:59.999 and not at 19:00:00.000

**Given** a user who signed in

**When** they use the session after 6 hours, a millisecond before 12 hours, and at 12 hours

**Then** the first two answers are 200 and the last is 401

### `AC-09` Signing out ends only that session

- **Unit:** `session`
- **Check:** `test`
- **Tests:** `test/acceptance/authentication/sign-out.test.ts`
- **Example:** with two sessions, signing out of the first gives 204; it then gives 401, also for a second sign-out and after a restart, and the second still gives 200

**Given** a user with two sessions, on a database file

**When** they sign out of one, and the app is restarted

**Then** that one gives 401 before and after the restart, and the other still holds
