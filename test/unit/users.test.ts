import assert from 'node:assert/strict';
import { scryptSync } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { hashPassword } from '../../src/modules/authentication/password.ts';
import { type TestApp, startApp } from '../helpers/app.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';

let app: TestApp;
beforeEach(async () => { app = await startApp(); });
afterEach(() => app.stop());

const create = (fields: object) =>
  app.send('POST', '/users', { email: 'ada@example.com', name: 'Ada', password: 'x'.repeat(10), ...fields });

test('limits count characters, and a name is answered as it was sent', async () => {
  assertError(await create({ password: '😀'.repeat(9) }), 400);
  const name = `a\u0000${'😀'.repeat(58)}`;
  assert.equal(assertStatus(await create({ name, password: '😀'.repeat(128) }), 201).name, name);
});

test('an email has 254 characters at most, not counting spaces at its ends', async () => {
  const email = (length: number) => `${'a'.repeat(length - 12)}@example.com`;
  assertError(await create({ email: email(255) }), 400);
  assert.equal(assertStatus(await create({ email: ` ${email(254)} ` }), 201).email, email(254));
});

test('refuses what is no address, half of a surrogate pair, a __proto__ field and no body', async () => {
  for (const email of ['ada@localhost', 'a b@example.com', 'ada@@example.com', '@example.com', '']) {
    assertError(await create({ email }), 400, email);
  }
  assertError(await create({ name: 'a\ud800' }), 400);
  assertError(await create({ password: `${'x'.repeat(10)}\ud800` }), 400);
  assertError(await create(JSON.parse('{"__proto__": 1}') as object), 400);
  assertError(await app.send('POST', '/users'), 400);
});

test('a password is hashed exactly as given, with a salt of its own', async () => {
  const password = '  Pass word e\u0301  ';
  const [first, second] = await Promise.all([hashPassword(password), hashPassword(password)]);
  assert.notEqual(first, second);
  const [kind, N, r, p, salt, key] = first.split('$');
  assert.equal(kind, 'scrypt');
  assert.equal(Buffer.from(salt!, 'base64').length, 16);
  const again = scryptSync(password, Buffer.from(salt!, 'base64'), 64, { N: Number(N), r: Number(r), p: Number(p) });
  assert.equal(again.toString('base64'), key);
});
