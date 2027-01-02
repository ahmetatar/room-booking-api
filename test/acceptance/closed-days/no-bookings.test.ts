import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { closeDay, openDay } from '../../helpers/closed-days.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('nobody books a room on a closed day', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const rooms = [await addRoom(app, 'Fuji'), await addRoom(app, 'Etna')];
  const users = [[ada, '10'], [bob, '12']] as const; // each at an hour of their own, so that none is in the way of the other
  const bookAll = async (date: string, judge: (answer: Awaited<ReturnType<typeof book>>, what: string) => void) => {
    for (const room of rooms) {
      for (const [user, hour] of users) judge(await book(app, user, room.id, `${date}T${hour}:00:00Z`, `${date}T${hour}:30:00Z`), `${room.name}, ${user.email}, ${date}`);
    }
  };
  const isBooked = (answer: Awaited<ReturnType<typeof book>>, what: string) => assertStatus(answer, 201, what);
  assertStatus(await closeDay(app, ada, '2027-01-06'), 201);
  await bookAll('2027-01-05', isBooked);
  await bookAll('2027-01-06', (answer, what) => assertError(answer, 400, what));
  await bookAll('2027-01-07', isBooked);
  for (const [user] of users) {
    const days = (await bookingsOf(app, user)).map((b) => b.startsAt.slice(0, 10));
    assert.deepEqual(days, ['2027-01-05', '2027-01-05', '2027-01-07', '2027-01-07']);
  }
  assertStatus(await openDay(app, ada, '2027-01-06'), 204);
  await bookAll('2027-01-06', isBooked);
});
