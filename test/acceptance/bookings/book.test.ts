import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('a booking is answered in UTC and is in the list of its user', async (t) => {
  const { now } = clockAt('2027-01-04T07:00:00.000Z');
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath, now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  const made = assertStatus(await book(app, ada, room.id, '2027-01-05T11:00:00+03:00', '2027-01-05T12:00:00+03:00'), 201);
  assert.ok(Number.isInteger(made.id));
  assert.deepEqual(made, { id: made.id, roomId: room.id, userId: ada.id, startsAt: '2027-01-05T08:00:00.000Z', endsAt: '2027-01-05T09:00:00.000Z' });
  assert.deepEqual(await bookingsOf(app, ada), [made]);
  await app.stop();
  app = await startApp({ databasePath, now });
  assert.deepEqual(await bookingsOf(app, ada), [made]);
});
