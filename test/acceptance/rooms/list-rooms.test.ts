import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { type Room, addRoom } from '../../helpers/rooms.ts';

test('the list has every room, by name', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  assert.deepEqual(assertStatus(await app.send('GET', '/rooms'), 200), { rooms: [] });
  const added: Room[] = [];
  for (const name of ['ışık', 'everest', 'Ararat', 'Zugspitze', 'Öykü', 'Fuji']) added.push(await addRoom(app, name, 4 + added.length, ['video']));
  const { rooms } = assertStatus(await app.send('GET', '/rooms'), 200);
  assert.deepEqual(rooms, ['Ararat', 'everest', 'Fuji', 'Zugspitze', 'Öykü', 'ışık'].map((name) => added.find((room) => room.name === name)));
});
