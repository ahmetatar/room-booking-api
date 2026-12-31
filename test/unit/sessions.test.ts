import assert from 'node:assert/strict';
import { createHash, scryptSync } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { hashPassword, isPassword } from '../../src/modules/authentication/password.ts';
import { type TestApp, startApp } from '../helpers/app.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';

let app: TestApp;
beforeEach(async () => { app = await startApp(); });
afterEach(() => app.stop());

const signIn = (email: string, password: string) => app.send('POST', '/sessions', { email, password });
const create = async (password: string) =>
  assertStatus(await app.send('POST', '/users', { email: 'ada@example.com', name: 'Ada', password }), 201);

test('a password is compared exactly as sent, also where the database or scrypt could change it', async () => {
  const password = ' pass\u0000word \ufffd ';
  await create(password);
  assertStatus(await signIn('ada@example.com', password), 201);
  for (const wrong of [password.trim(), ' pass\u0000other \ufffd ', password.replace('\ufffd', '\ud800'), 'x'.repeat(50_000)]) {
    assertError(await signIn('ada@example.com', wrong), 401);
  }
});

test('a text that only starts like an email with an account is not that email', async () => {
  await create('x'.repeat(10));
  for (const email of ['ada@example.com\u0000x', 'ada@example.com\ud800', `ada@example.com${'a'.repeat(300)}`, '']) {
    assertError(await signIn(email, 'x'.repeat(10)), 401, email);
  }
});

test('a field that is missing, not a text or unknown is 400', async () => {
  const fields = { email: 'ada@example.com', password: 'x' };
  for (const body of [undefined, [], { password: 'x' }, { ...fields, email: null }, { ...fields, password: ['x'] }, { ...fields, name: 'Ada' }]) {
    assertError(await app.send('POST', '/sessions', body), 400, JSON.stringify(body));
  }
});

test('U+0000 at the end of a password counts, although HMAC pads a key with zero bytes', async () => {
  await create('correct horse battery');
  for (const zeros of [1, 3, 43]) assertError(await signIn('ada@example.com', `correct horse battery${'\u0000'.repeat(zeros)}`), 401);
});

test('a password that ends in U+0000 is not right without it', async () => {
  await create('x'.repeat(10) + '\u0000');
  assertStatus(await signIn('ada@example.com', 'x'.repeat(10) + '\u0000'), 201);
  for (const wrong of ['x'.repeat(10), 'x'.repeat(10) + '\u0000\u0000']) assertError(await signIn('ada@example.com', wrong), 401);
});

test('the SHA-256 of a long password, which HMAC uses as its key, is not that password', async () => {
  // such a digest is seldom valid text, so the stored key is compared with what the digest gives
  const long = 'y'.repeat(65);
  const stored = await hashPassword(long);
  const [, N, r, p, salt, key] = stored.split('$');
  const digest = createHash('sha256').update(long).digest();
  const asKey = scryptSync(digest, Buffer.from(salt!, 'base64'), 64, { N: Number(N), r: Number(r), p: Number(p) });
  assert.notEqual(asKey.toString('base64'), key);
  assert.equal(await isPassword(long, stored), true);
});

test('the scheme Bearer is read in any case, and nothing else than one token after it', async () => {
  await create('x'.repeat(10));
  const { token } = assertStatus(await signIn('ada@example.com', 'x'.repeat(10)), 201);
  const me = (authorization: string) => app.send('GET', '/me', undefined, { authorization });
  for (const scheme of ['Bearer', 'bearer', 'BEARER']) assertStatus(await me(`${scheme} ${token}`), 200, scheme);
  for (const wrong of [`Basic ${token}`, `Bearer${token}`, `Bearer ${token} x`, `Bearer ${token}, Bearer ${token}`, 'Bearer', token]) {
    assertError(await me(wrong), 401, wrong);
  }
});
