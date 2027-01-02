import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { closeDay, openDay } from '../../helpers/closed-days.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('bookings that are there stay when a day is closed', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const room = await addRoom(app, 'Fuji');
  const nine = ['2027-01-06T09:00:00Z', '2027-01-06T10:00:00Z'] as const;
  const ten = ['2027-01-06T10:00:00Z', '2027-01-06T11:00:00Z'] as const;
  const first = assertStatus(await book(app, bob, room.id, ...nine), 201);
  const second = assertStatus(await book(app, bob, room.id, ...ten), 201);
  assertStatus(await closeDay(app, ada, '2027-01-06'), 201);
  assert.deepEqual(await bookingsOf(app, bob), [first, second]);
  assertStatus(await app.send('DELETE', `/bookings/${first.id}`, undefined, bob.headers), 204);
  assertError(await book(app, ada, room.id, ...nine), 400, 'the time is free, and the day closed');
  assertStatus(await openDay(app, ada, '2027-01-06'), 204);
  assert.deepEqual(await bookingsOf(app, bob), [second]);
  assertError(await book(app, ada, room.id, ...ten), 409);
  assertStatus(await book(app, ada, room.id, ...nine), 201);
});
