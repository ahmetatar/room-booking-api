import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { startApp } from '../../helpers/app.ts';
import { EQUIPMENT, addRoom, roomNames } from '../../helpers/rooms.ts';
import { property } from '../../helpers/property.ts';

const room = fc.record({ capacity: fc.integer({ min: 1, max: 20 }), equipment: fc.subarray(EQUIPMENT) });
const query = fc.record({
  minCapacity: fc.option(fc.integer({ min: 1, max: 22 }), { nil: undefined }),
  equipment: fc.option(fc.shuffledSubarray(EQUIPMENT, { minLength: 1 }), { nil: undefined }),
});

test('the list has exactly the rooms that meet every filter', async () => {
  await fc.assert(fc.asyncProperty(fc.array(room, { maxLength: 12 }), query, async (rooms, { minCapacity, equipment }) => {
    const app = await startApp();
    try {
      const name = (i: number) => `room ${String(i).padStart(2, '0')}`;
      for (const [i, { capacity, equipment: has }] of rooms.entries()) await addRoom(app, name(i), capacity, has);
      const wanted = [...rooms.entries()]
        .filter(([, r]) => (minCapacity === undefined || r.capacity >= minCapacity) && (equipment ?? []).every((thing) => r.equipment.includes(thing)))
        .map(([i]) => name(i));
      const parameters = [...(minCapacity === undefined ? [] : [`minCapacity=${minCapacity}`]), ...(equipment ? [`equipment=${equipment.join(',')}`] : [])];
      assert.deepEqual(await roomNames(app, `?${parameters.join('&')}`), wanted);
    } finally {
      await app.stop();
    }
  }), property);
});
