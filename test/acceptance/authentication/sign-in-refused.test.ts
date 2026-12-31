import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { PASSWORD } from '../../helpers/users.ts';

test('a wrong password and an unknown email look the same', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  assertStatus(await app.send('POST', '/users', { email: 'ada@example.com', name: 'Ada', password: PASSWORD }), 201);
  const wrong = await app.send('POST', '/sessions', { email: 'ada@example.com', password: `${PASSWORD} ` });
  const unknown = await app.send('POST', '/sessions', { email: 'bob@example.com', password: PASSWORD });
  assertError(wrong, 401);
  assertError(unknown, 401);
  assert.deepEqual(unknown.body, wrong.body);
  for (const [email, password] of [['ada@example.com', 'wrong'], ['ada@example.com', ''], ['ada', PASSWORD]]) {
    const answer = await app.send('POST', '/sessions', { email, password });
    assertError(answer, 401, `${email} ${password}`);
    assert.deepEqual(answer.body, wrong.body);
  }
  assertError(await app.send('POST', '/sessions', { email: 'ada@example.com', password: 5 }), 400);
  assertError(await app.send('POST', '/sessions', { email: 'ada@example.com' }), 400);
  assertError(await app.send('POST', '/sessions', { email: 'ada@example.com', password: PASSWORD, remember: true }), 400);
});
