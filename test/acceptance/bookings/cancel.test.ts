import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('cancelling frees the time', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const room = await addRoom(app, 'Fuji');
  const time = ['2027-01-05T10:00:00Z', '2027-01-05T11:00:00Z'] as const;
  const kept = assertStatus(await book(app, ada, room.id, '2027-01-05T08:00:00Z', '2027-01-05T09:00:00Z'), 201);
  const { id } = assertStatus(await book(app, ada, room.id, ...time), 201);
  const cancel = () => app.send('DELETE', `/bookings/${id}`, undefined, ada.headers);
  assert.equal(assertStatus(await cancel(), 204), null);
  assert.deepEqual(await bookingsOf(app, ada), [kept]);
  assertError(await cancel(), 404);
  const next = assertStatus(await book(app, ada, room.id, '2027-01-06T10:00:00Z', '2027-01-06T11:00:00Z'), 201);
  assertError(await cancel(), 404, 'the old id, after a new booking');
  assert.deepEqual(await bookingsOf(app, ada), [kept, next]);
  assertStatus(await book(app, bob, room.id, ...time), 201);
  assert.equal((await bookingsOf(app, bob)).length, 1);
});
