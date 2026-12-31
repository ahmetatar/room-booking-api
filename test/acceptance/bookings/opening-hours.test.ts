import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('a booking is within the opening hours, in the time zone of the office', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  let rooms = 0;
  let booked = 0;
  // each in a room of its own, so that none is in the way of another
  const tryAll = async (cases: [number, string, string][]) => {
    for (const [status, from, to] of cases) {
      const room = await addRoom(app, `Room ${rooms += 1}`);
      const answer = await book(app, ada, room.id, from, to);
      if (status === 201) {
        assertStatus(answer, 201, `${from} to ${to}`);
        booked += 1;
      } else assertError(answer, status, `${from} to ${to}`);
    }
  };
  const settings = async (change: object) => assertStatus(await app.send('PATCH', '/settings', change), 200);

  await settings({ timeZone: 'Europe/Berlin' }); // 08:00 to 18:00, an hour before UTC in winter and two in summer
  await tryAll([
    [201, '2027-01-05T07:00:00Z', '2027-01-05T17:00:00Z'],
    [400, '2027-01-05T06:59:00Z', '2027-01-05T08:00:00Z'],
    [400, '2027-01-05T16:00:00Z', '2027-01-05T17:01:00Z'],
    [201, '2027-07-06T06:00:00Z', '2027-07-06T16:00:00Z'],
    [400, '2027-07-06T05:59:00Z', '2027-07-06T07:00:00Z'],
    [400, '2027-07-06T15:00:00Z', '2027-07-06T16:01:00Z'],
    [400, '2027-01-05T09:00:00Z', '2027-01-06T10:00:00Z'], // both within the hours, on two days
    [400, '2027-01-05T18:00:00Z', '2027-01-05T19:00:00Z'],
    [400, '2027-01-05T16:00:00Z', '2027-01-05T23:00:00Z'], // until midnight, when it closes at 18:00
  ]);
  await settings({ closesAt: '24:00' });
  await tryAll([
    [201, '2027-01-05T22:00:00Z', '2027-01-05T23:00:00Z'], // until midnight in Berlin
    [400, '2027-01-05T22:00:00Z', '2027-01-05T23:01:00Z'],
    [400, '2027-01-05T22:00:00Z', '2027-01-06T23:00:00Z'], // until the midnight after
  ]);
  await settings({ opensAt: '00:00' });
  await tryAll([
    [201, '2027-01-05T23:00:00Z', '2027-01-06T23:00:00Z'], // the whole of 6 January
    [400, '2027-01-05T22:59:00Z', '2027-01-06T01:00:00Z'],
  ]);
  await settings({ opensAt: '12:00', closesAt: '13:00', timeZone: 'Asia/Tokyo' });
  assert.equal((await bookingsOf(app, ada)).length, booked, 'a later change of the hours leaves the bookings');
});
