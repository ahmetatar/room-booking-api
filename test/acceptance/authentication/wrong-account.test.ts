import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('wrong input creates no account', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const right = { email: 'ada@example.com', name: 'Ada', password: 'x'.repeat(10) };
  for (const wrong of [
    { email: undefined }, { email: 'ada' }, { email: 'ada@' }, { email: `${'a'.repeat(250)}@example.com` }, { email: 5 },
    { name: undefined }, { name: '  ' }, { name: 'x'.repeat(61) },
    { password: undefined }, { password: 'x'.repeat(9) }, { password: 'x'.repeat(129) }, { password: 1234567890 },
    { admin: true },
  ]) assertError(await app.send('POST', '/users', { ...right, ...wrong }), 400, JSON.stringify(wrong));
  assert.equal(assertStatus(await app.send('POST', '/users', right), 201).email, 'ada@example.com');
  assertStatus(await app.send('POST', '/users', { ...right, email: 'bob@example.com', password: 'x'.repeat(128) }), 201);
});
