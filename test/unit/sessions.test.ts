import { afterEach, beforeEach, test } from 'node:test';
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
