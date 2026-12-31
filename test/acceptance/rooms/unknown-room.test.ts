import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { addRoom } from '../../helpers/rooms.ts';

test('an unknown room is a 404', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const { id } = await addRoom(app, 'Fuji');
  assert.equal(assertStatus(await app.send('GET', `/rooms/${id}`), 200).name, 'Fuji');
  for (const other of [id + 1, 'abc', `${id}.5`, `${id}x`, `${id}e0`, `0x${id}`, `%20${id}`, -1]) assertError(await app.send('GET', `/rooms/${other}`), 404, String(other));
});
