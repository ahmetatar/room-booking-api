import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { addRoom, roomNames } from '../../helpers/rooms.ts';

test('only rooms that are large enough are listed', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const [name, capacity] of [['Small', 4], ['Middle', 8], ['Large', 12]] as const) await addRoom(app, name, capacity);
  assert.deepEqual(await roomNames(app, '?minCapacity=8'), ['Large', 'Middle']);
  assert.deepEqual(await roomNames(app, '?minCapacity=9'), ['Large']);
  assert.deepEqual(await roomNames(app, '?minCapacity=501'), []);
  assert.deepEqual(await roomNames(app, '?minCapacity=99999999999999999999'), []);
  assert.deepEqual(await roomNames(app, '?minCapacity=1'), ['Large', 'Middle', 'Small']);
});
