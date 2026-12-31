import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('a booking that has started stays', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const [room, other] = [await addRoom(app, 'Fuji'), await addRoom(app, 'Ararat')];
  const time = ['2027-01-04T10:00:00Z', '2027-01-04T11:00:00Z'] as const;
  const first = assertStatus(await book(app, ada, room.id, ...time), 201);
  const second = assertStatus(await book(app, ada, other.id, ...time), 201);
  const cancel = (id: number) => app.send('DELETE', `/bookings/${id}`, undefined, ada.headers);
  clock.set('2027-01-04T09:59:59.999Z');
  assertStatus(await cancel(first.id), 204);
  for (const time of ['2027-01-04T10:00:00.000Z', '2027-01-04T12:00:00.000Z']) {
    clock.set(time);
    assertError(await cancel(second.id), 409, time);
    assertError(await app.send('DELETE', `/bookings/${second.id}`, undefined, bob.headers), 404, `${time}, someone else`);
  }
  assert.deepEqual(await bookingsOf(app, ada), [second]);
});
