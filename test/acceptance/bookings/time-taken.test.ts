import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('a time that is taken is refused', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const [room, other] = [await addRoom(app, 'Fuji'), await addRoom(app, 'Ararat')];
  const ask = (user: typeof ada, id: number, from: string, to: string) => book(app, user, id, `2027-01-05T${from}:00Z`, `2027-01-05T${to}:00Z`);
  assertStatus(await ask(ada, room.id, '10:00', '11:00'), 201);
  for (const [from, to] of [['09:30', '10:30'], ['10:30', '11:30'], ['10:15', '10:45'], ['09:00', '12:00'], ['10:00', '11:00'], ['09:00', '10:01'], ['10:59', '12:00']] as const) {
    assertError(await ask(bob, room.id, from, to), 409, `${from} to ${to}`);
  }
  assertError(await ask(ada, room.id, '10:00', '11:00'), 409, 'her own time');
  assert.deepEqual(await bookingsOf(app, bob), []);
  assertStatus(await ask(bob, room.id, '09:00', '10:00'), 201, 'until it starts');
  assertStatus(await ask(bob, room.id, '11:00', '12:00'), 201, 'from its end');
  assertStatus(await ask(bob, other.id, '10:00', '11:00'), 201, 'another room');
});
