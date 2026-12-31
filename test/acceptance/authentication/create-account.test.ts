import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { PASSWORD } from '../../helpers/users.ts';

test('a new account is answered without its password', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const user = assertStatus(await app.send('POST', '/users', { email: ' Ada@Example.com ', name: ' Ada ', password: PASSWORD }), 201);
  assert.ok(Number.isInteger(user.id));
  assert.deepEqual(user, { id: user.id, email: 'ada@example.com', name: 'Ada' });
});
