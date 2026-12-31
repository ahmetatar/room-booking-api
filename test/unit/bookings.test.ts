import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isWithinOpeningHours } from '../../src/modules/bookings/hours.ts';
import { startApp } from '../helpers/app.ts';
import { book } from '../helpers/bookings.ts';
import { clockAt } from '../helpers/clock.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';
import { addRoom } from '../helpers/rooms.ts';
import { newUser } from '../helpers/users.ts';

const within = (timeZone: string, opensAt: string, closesAt: string, from: string, to: string) =>
  isWithinOpeningHours({ timeZone, opensAt, closesAt }, new Date(from), new Date(to));

test('a day that summer time ends at midnight, or starts at it, ends with the first moment after it', () => {
  // In Santiago 2027-09-05 begins at 01:00: 00:00 is skipped.
  assert.equal(within('America/Santiago', '08:00', '24:00', '2027-09-04T20:00:00Z', '2027-09-05T04:00:00Z'), true);
  assert.equal(within('America/Santiago', '08:00', '24:00', '2027-09-04T20:00:00Z', '2027-09-05T04:01:00Z'), false);
  // 2027-04-03 has the hour from 23:00 twice there, and midnight comes after the second one.
  assert.equal(within('America/Santiago', '08:00', '24:00', '2027-04-03T20:00:00Z', '2027-04-04T04:00:00Z'), true);
  assert.equal(within('America/Santiago', '08:00', '24:00', '2027-04-03T20:00:00Z', '2027-04-04T04:01:00Z'), false);
});

test('the date is the one of the office, not the one in UTC', () => {
  assert.equal(within('Asia/Tokyo', '08:00', '18:00', '2027-01-04T23:00:00Z', '2027-01-05T01:00:00Z'), true);
});

test('a booking is for whole minutes, also below a millisecond, and ends before the year 10000', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  assertError(await book(app, ada, room.id, '2027-01-05T09:00:00.0001Z', '2027-01-05T10:00:00Z'), 400);
  assertError(await book(app, ada, room.id, '9999-12-31T17:00:00Z', '9999-12-31T23:00:00-05:00'), 400);
  const made = assertStatus(await book(app, ada, room.id, '2027-01-05T14:30:00.000+05:30', '2027-01-05T10:00:00Z'), 201);
  assert.equal(made.startsAt, '2027-01-05T09:00:00.000Z');
});

test('a time that is no date and time is refused with 400, also when the rest of the checks pass it', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  const right = { start: '2027-03-02T09:00:00Z', end: '2027-03-02T10:00:00Z' };
  for (const wrong of [
    '2027-02-29T09:00:00Z', '2027-03-02T09:00:00+0300', '2027-03-02T24:00:00Z', ' 2027-03-02T09:00:00Z', '2027-03-02T09:00:00Z ',
    'x2027-03-02T09:00:00+03:00', 'T09:00:00Z',
  ]) {
    assertError(await book(app, ada, room.id, wrong, right.end), 400, `startsAt ${wrong}`);
    assertError(await book(app, ada, room.id, right.start, wrong), 400, `endsAt ${wrong}`);
  }
});

test('a time is taken by its moments, however its offset is written', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  assertStatus(await book(app, ada, room.id, '2027-01-05T09:00:00Z', '2027-01-05T10:00:00Z'), 201);
  assertError(await book(app, ada, room.id, '2027-01-05T12:59:00+03:00', '2027-01-05T13:59:00+03:00'), 409);
  assertStatus(await book(app, ada, room.id, '2027-01-05T13:00:00+03:00', '2027-01-05T14:00:00+03:00'), 201);
});

test('only an id of digits cancels a booking, and the newest id is not given again', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const room = await addRoom(app, 'Fuji');
  const make = async () => assertStatus(await book(app, ada, room.id, '2027-01-05T09:00:00Z', '2027-01-05T10:00:00Z'), 201);
  const cancel = (id: string) => app.send('DELETE', `/bookings/${id}`, undefined, ada.headers);
  const { id } = await make();
  for (const wrong of [`${id}.0`, `+${id}`, `0x${id}`, `${id}e0`, `%20${id}`, '9'.repeat(400)]) assertError(await cancel(wrong), 404, wrong);
  assertStatus(await cancel(String(id)), 204);
  assert.ok((await make()).id > id);
});
