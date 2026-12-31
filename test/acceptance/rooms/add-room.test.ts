import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import type { Room } from '../../helpers/rooms.ts';

test('a room that was added can be read, also after a restart', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const fuji: Room = assertStatus(await app.send('POST', '/rooms', { name: ' Fuji ', capacity: 8, equipment: ['whiteboard', 'screen', 'screen'] }), 201);
  const ararat: Room = assertStatus(await app.send('POST', '/rooms', { name: 'Ararat', capacity: 500 }), 201);
  assert.ok(Number.isInteger(fuji.id) && Number.isInteger(ararat.id) && fuji.id !== ararat.id);
  assert.deepEqual(fuji, { id: fuji.id, name: 'Fuji', capacity: 8, equipment: ['screen', 'whiteboard'] });
  assert.deepEqual(ararat, { id: ararat.id, name: 'Ararat', capacity: 500, equipment: [] });
  for (const again of [false, true]) {
    if (again) {
      await app.stop();
      app = await startApp({ databasePath });
    }
    for (const room of [fuji, ararat]) assert.deepEqual(assertStatus(await app.send('GET', `/rooms/${room.id}`), 200), room);
  }
});
