import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('nobody can cancel the booking of someone else', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const room = await addRoom(app, 'Fuji');
  const made = assertStatus(await book(app, ada, room.id, '2027-01-05T10:00:00Z', '2027-01-05T11:00:00Z'), 201);
  const cancel = (id: unknown, headers = {}) => app.send('DELETE', `/bookings/${id}`, undefined, headers);
  assertError(await cancel(made.id), 401);
  const [hers, unknown, noId] = [await cancel(made.id, bob.headers), await cancel(9999, bob.headers), await cancel('abc', bob.headers)];
  for (const answer of [hers, unknown, noId]) assertError(answer, 404);
  assert.deepEqual(hers.body, unknown.body);
  assert.deepEqual(await bookingsOf(app, ada), [made]);
  assertStatus(await cancel(made.id, ada.headers), 204);
});
