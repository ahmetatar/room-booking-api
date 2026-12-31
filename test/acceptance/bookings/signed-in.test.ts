import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser, signIn } from '../../helpers/users.ts';

test('only a signed-in user can book or see bookings', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  const body = { roomId: room.id, startsAt: '2027-01-05T09:00:00Z', endsAt: '2027-01-05T10:00:00Z' };
  clock.set('2027-01-04T19:00:00.000Z');
  for (const headers of [{}, { authorization: 'Bearer x' }, ada.headers] as Record<string, string>[]) {
    assertError(await app.send('POST', '/bookings', body, headers), 401);
    assertError(await app.send('POST', '/bookings', { roomId: 'x' }, headers), 401);
    assertError(await app.send('GET', '/bookings', undefined, headers), 401);
  }
  const again = { headers: await signIn(app, ada.email) };
  assert.deepEqual(await bookingsOf(app, again), []);
  assertStatus(await app.send('POST', '/bookings', body, again.headers), 201);
});
