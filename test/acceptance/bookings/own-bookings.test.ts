import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser, signIn } from '../../helpers/users.ts';

test('users see only their own bookings, by start', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const room = await addRoom(app, 'Fuji');
  const other = await addRoom(app, 'Ararat');
  const late = assertStatus(await book(app, ada, room.id, '2027-01-05T10:00:00Z', '2027-01-05T11:00:00Z'), 201);
  const early = assertStatus(await book(app, ada, room.id, '2027-01-05T08:00:00Z', '2027-01-05T09:00:00Z'), 201);
  const same = assertStatus(await book(app, ada, other.id, '2027-01-05T08:00:00Z', '2027-01-05T08:30:00Z'), 201);
  const his = assertStatus(await book(app, bob, room.id, '2027-01-05T09:00:00Z', '2027-01-05T10:00:00Z'), 201);
  assert.deepEqual(await bookingsOf(app, ada), [early, same, late]);
  assert.deepEqual(await bookingsOf(app, bob), [his]);
  clock.set('2027-01-06T12:00:00.000Z');
  assert.deepEqual(await bookingsOf(app, { headers: await signIn(app, ada.email) }), [early, same, late]);
});
