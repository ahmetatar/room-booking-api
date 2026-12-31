import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertStatus } from '../../helpers/expect.ts';

test('a name is kept as it was sent', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const names = ['ŞİŞLİ', 'ışık', 'Öykü'.normalize('NFD')];
  for (const name of names) {
    const added = assertStatus(await app.send('POST', '/rooms', { name, capacity: 8 }), 201);
    assert.equal(added.name, name);
    assert.equal(assertStatus(await app.send('GET', `/rooms/${String(added.id)}`), 200).name, name);
  }
  const { rooms } = assertStatus(await app.send('GET', '/rooms'), 200);
  assert.deepEqual((rooms as { name: string }[]).map((room) => room.name).sort(), [...names].sort());
});
