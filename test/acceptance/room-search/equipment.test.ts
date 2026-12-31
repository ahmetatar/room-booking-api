import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { addRoom, roomNames } from '../../helpers/rooms.ts';

test('only rooms with all the equipment are listed', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  await addRoom(app, 'Bare');
  await addRoom(app, 'Call', 8, ['phone']);
  await addRoom(app, 'Show', 8, ['screen', 'whiteboard']);
  await addRoom(app, 'Studio', 8, ['phone', 'screen', 'video']);
  assert.deepEqual(await roomNames(app, '?equipment=screen,phone'), ['Studio']);
  assert.deepEqual(await roomNames(app, '?equipment=phone,screen'), ['Studio']);
  for (const query of ['?equipment=screen', '?equipment=screen,screen']) assert.deepEqual(await roomNames(app, query), ['Show', 'Studio']);
  assert.deepEqual(await roomNames(app, '?equipment=video,whiteboard'), []);
});
