import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { databaseFile, storedValues } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { PASSWORD } from '../../helpers/users.ts';

test('the right password starts a session of 12 hours', async (t) => {
  const databasePath = databaseFile(t);
  const app = await startApp({ databasePath, now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  assertStatus(await app.send('POST', '/users', { email: 'ada@example.com', name: 'Ada', password: PASSWORD }), 201);
  const tokens: string[] = [];
  for (const email of ['ADA@example.com', ' ada@example.com ']) {
    const session = assertStatus(await app.send('POST', '/sessions', { email, password: PASSWORD }), 201);
    assert.deepEqual(session, { token: session.token, expiresAt: '2027-01-04T19:00:00.000Z' });
    assert.ok(typeof session.token === 'string' && session.token.length >= 20, 'a token nobody can guess');
    tokens.push(session.token);
  }
  assert.notEqual(tokens[0], tokens[1]);
  const values = storedValues(databasePath);
  for (const token of tokens) assert.ok(!values.some((v) => v.includes(token)), 'no value holds the token');
});
