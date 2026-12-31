import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { startApp } from '../../helpers/app.ts';
import { book, bookingsOf } from '../../helpers/bookings.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { property } from '../../helpers/property.ts';
import { addRoom } from '../../helpers/rooms.ts';
import { newUser } from '../../helpers/users.ts';

const request = fc.record({ room: fc.integer({ min: 0, max: 1 }), start: fc.integer({ min: 0, max: 20 }), length: fc.integer({ min: 1, max: 8 }) });
const at = (quarters: number) => new Date(Date.UTC(2027, 0, 5, 8, quarters * 15)).toISOString();

test('no two bookings of a room ever overlap', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  assertStatus(await app.send('PATCH', '/settings', { opensAt: '00:00', closesAt: '24:00' }), 200);
  const ada = await newUser(app, 'Ada');
  let run = 0;
  await fc.assert(fc.asyncProperty(fc.array(request, { minLength: 1, maxLength: 12 }), async (requests) => {
    run += 1;
    const rooms = [await addRoom(app, `A ${run}`), await addRoom(app, `B ${run}`)];
    const booked: typeof requests = [];
    for (const { room, start, length } of requests) {
      const isTaken = booked.some((b) => b.room === room && start < b.start + b.length && b.start < start + length);
      const answer = await book(app, ada, rooms[room]!.id, at(start), at(start + length));
      if (isTaken) assertError(answer, 409);
      else {
        assertStatus(answer, 201);
        booked.push({ room, start, length });
      }
    }
    const ids = rooms.map((r) => r.id);
    assert.equal((await bookingsOf(app, ada)).filter((b) => ids.includes(b.roomId)).length, booked.length);
  }), property);
});
