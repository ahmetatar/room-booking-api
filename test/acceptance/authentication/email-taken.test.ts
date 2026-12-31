import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { PASSWORD } from '../../helpers/users.ts';

test('an email has one account', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const create = (email: string) => app.send('POST', '/users', { email, name: 'Ada', password: PASSWORD });
  assertStatus(await create('ada@example.com'), 201);
  assertError(await create('ada@example.com'), 409);
  assertError(await create(' ADA@example.com'), 409);
  assert.equal(assertStatus(await create('ada2@example.com'), 201).email, 'ada2@example.com');
  const atOnce = await Promise.all(Array.from({ length: 10 }, () => create('bob@example.com')));
  assert.deepEqual(atOnce.map((a) => a.status).sort(), [201, ...Array.from({ length: 9 }, () => 409)]);
});
