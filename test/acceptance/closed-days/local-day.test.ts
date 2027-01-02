import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { book } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { closeDay } from '../../helpers/closed-days.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

test('a closed day is a day of the time zone of the office', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  let rooms = 0;
  // each in a room of its own, so that none is in the way of another
  const tryAll = async (cases: [number, string, string][]) => {
    for (const [status, from, to] of cases) {
      const room = await addRoom(app, `Room ${rooms += 1}`);
      const answer = await book(app, ada, room.id, from, to);
      if (status === 201) assertStatus(answer, 201, `${from} to ${to}`);
      else assertError(answer, status, `${from} to ${to}`);
    }
  };
  const settings = async (change: object) => assertStatus(await app.send('PATCH', '/settings', change), 200);

  await settings({ opensAt: '00:00', closesAt: '24:00', timeZone: 'Pacific/Auckland' }); // 13 hours before UTC in January, 12 in July
  assertStatus(await closeDay(app, ada, '2027-01-06'), 201);
  assertStatus(await closeDay(app, ada, '2027-07-07'), 201);
  await tryAll([
    [201, '2027-01-05T10:00:00Z', '2027-01-05T11:00:00Z'], // until the midnight the closed day begins with
    [400, '2027-01-05T11:00:00Z', '2027-01-05T12:00:00Z'],
    [400, '2027-01-06T10:00:00Z', '2027-01-06T11:00:00Z'], // until the midnight it ends with
    [201, '2027-01-06T11:00:00Z', '2027-01-06T12:00:00Z'],
    [201, '2027-07-06T11:00:00Z', '2027-07-06T12:00:00Z'],
    [400, '2027-07-06T12:00:00Z', '2027-07-06T13:00:00Z'],
    [400, '2027-07-07T11:00:00Z', '2027-07-07T12:00:00Z'],
    [201, '2027-07-07T12:00:00Z', '2027-07-07T13:00:00Z'],
  ]);
  await settings({ timeZone: 'America/Los_Angeles' }); // 8 hours after UTC in January, 7 in July
  await tryAll([
    [201, '2027-01-05T11:00:00Z', '2027-01-05T12:00:00Z'], // was on the closed day in Auckland
    [201, '2027-01-06T07:00:00Z', '2027-01-06T08:00:00Z'],
    [400, '2027-01-06T08:00:00Z', '2027-01-06T09:00:00Z'],
    [400, '2027-01-07T07:00:00Z', '2027-01-07T08:00:00Z'],
    [201, '2027-01-07T08:00:00Z', '2027-01-07T09:00:00Z'],
    [201, '2027-07-07T06:00:00Z', '2027-07-07T07:00:00Z'],
    [400, '2027-07-07T07:00:00Z', '2027-07-07T08:00:00Z'],
  ]);
});
