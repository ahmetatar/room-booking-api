import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('wrong input books nothing', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T09:00:30.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  const right = { roomId: room.id, startsAt: '2027-01-05T09:00:00Z', endsAt: '2027-01-05T10:00:00Z' };
  const send = (change: object) => app.send('POST', '/bookings', { ...right, ...change }, ada.headers);
  for (const wrong of [
    { endsAt: '2027-01-05T09:00:00Z' }, { endsAt: '2027-01-05T08:30:00Z' }, { startsAt: '2027-01-04T08:59:00Z', endsAt: '2027-01-04T10:00:00Z' },
    { startsAt: '2027-01-05T09:00:30Z' }, { endsAt: '2027-01-05T10:00:00.500Z' }, { startsAt: '2027-01-05T09:00:00' }, { startsAt: '2027-01-05T09:00Z' }, { startsAt: '2027-01-05' },
    { endsAt: '2027-02-30T10:00:00Z' }, { startsAt: undefined }, { endsAt: undefined }, { roomId: undefined }, { roomId: '1' }, { roomId: 1.5 }, { title: 'Weekly' },
  ]) assertError(await send(wrong), 400, JSON.stringify(wrong));
  assertError(await send({ roomId: 99 }), 404);
  assert.deepEqual(await bookingsOf(app, ada), []);
  assertStatus(await send({ startsAt: '2027-01-04T09:00:00Z', endsAt: '2027-01-04T09:01:00Z' }), 201, 'from the minute that is running');
});
