import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError } from '../../helpers/expect.ts';
import { addRoom, roomNames } from '../../helpers/rooms.ts';

test('order and filters go together', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const [name, capacity] of [['Fuji', 8], ['ararat', 8], ['Everest', 4], ['Zugspitze', 12]] as const) await addRoom(app, name, capacity, ['screen']);
  await addRoom(app, 'Blank', 9);
  assert.deepEqual(await roomNames(app, '?minCapacity=8&sort=-capacity&equipment=screen'), ['Zugspitze', 'ararat', 'Fuji']);
  for (const query of ['sort=size', 'sort=', 'sort=Name', 'sort=name&sort=capacity', 'minCapacity=8&sort=--capacity']) {
    assertError(await app.send('GET', `/rooms?${query}`), 400, query);
  }
});
