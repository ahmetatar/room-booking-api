import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { addRoom, roomNames } from '../../helpers/rooms.ts';

test('the list can be ordered by capacity or name', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const [name, capacity] of [['Fuji', 8], ['ararat', 8], ['Everest', 4], ['Zugspitze', 12]] as const) await addRoom(app, name, capacity);
  assert.deepEqual(await roomNames(app, '?sort=capacity'), ['Everest', 'ararat', 'Fuji', 'Zugspitze']);
  assert.deepEqual(await roomNames(app, '?sort=-capacity'), ['Zugspitze', 'ararat', 'Fuji', 'Everest']);
  assert.deepEqual(await roomNames(app, '?sort=name'), ['ararat', 'Everest', 'Fuji', 'Zugspitze']);
  assert.deepEqual(await roomNames(app, '?sort=-name'), ['Zugspitze', 'Fuji', 'Everest', 'ararat']);
  assert.deepEqual(await roomNames(app), ['ararat', 'Everest', 'Fuji', 'Zugspitze']);
});
