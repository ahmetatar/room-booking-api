import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('of many requests at once, one gets the room', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const users = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const room = await addRoom(app, 'Fuji');
  // several hours in turn: the more often it is tried, the smaller the gap between check and write that shows
  const hours = ['08', '09', '10', '11', '12', '13', '14', '15'];
  for (const hour of hours) {
    const answers = await Promise.all(Array.from({ length: 20 }, (_, i) =>
      book(app, users[i % 2]!, room.id, `2027-01-05T${hour}:00:00Z`, `2027-01-05T${hour}:30:00Z`)));
    assert.deepEqual(answers.map((a) => a.status).sort(), [201, ...Array.from({ length: 19 }, () => 409)]);
  }
  const lists = await Promise.all(users.map((user) => bookingsOf(app, user)));
  assert.equal(lists.flat().length, hours.length);
});
