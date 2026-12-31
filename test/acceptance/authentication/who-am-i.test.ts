import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('the product knows who is signed in', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  assert.deepEqual(assertStatus(await app.send('GET', '/me', undefined, ada.headers), 200), { id: ada.id, email: 'ada@example.com', name: 'Ada' });
  assert.deepEqual(assertStatus(await app.send('GET', '/me', undefined, bob.headers), 200), { id: bob.id, email: 'bob@example.com', name: 'Bob' });
  const token = ada.headers.authorization.replace('Bearer ', '');
  for (const headers of [{}, { authorization: 'Bearer x' }, { authorization: 'Bearer ' }, { authorization: token }, { authorization: `Bearer ${token}x` }]) {
    assertError(await app.send('GET', '/me', undefined, headers as Record<string, string>), 401, JSON.stringify(headers));
  }
});
