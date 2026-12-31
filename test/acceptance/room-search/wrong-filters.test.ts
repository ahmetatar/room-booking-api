import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError } from '../../helpers/expect.ts';
import { addRoom, roomNames } from '../../helpers/rooms.ts';

test('a wrong filter is refused', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  await addRoom(app, 'Fuji');
  for (const query of [
    'minCapacity=0', 'minCapacity=-1', 'minCapacity=2.5', 'minCapacity=', 'minCapacity=many', 'minCapacity=0x1', 'minCapacity=1e1', 'minCapacity=%201', 'minCapacity=2&minCapacity=3',
    'equipment=', 'equipment=sofa', 'equipment=screen,', 'equipment=screen,sofa', 'equipment=screen&equipment=phone',
  ]) assertError(await app.send('GET', `/rooms?${query}`), 400, query);
  assert.deepEqual(await roomNames(app, '?color=blue'), ['Fuji']);
});
