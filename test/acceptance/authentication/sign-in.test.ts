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
    assert.ok(typeof session.token === 'string' && session.token.length >= 43, 'a token of 32 bytes or more');
    tokens.push(session.token);
  }
  assert.notEqual(tokens[0], tokens[1]);
  const values = storedValues(databasePath);
  for (const token of tokens) {
    const forms = [token, Buffer.from(token).toString('base64'), Buffer.from(token).toString('hex'), Buffer.from(token, 'base64url'), Buffer.from(token, 'hex')];
    // a token that is no hex decodes to a byte or two, which any value may hold
    for (const form of forms.filter((f) => f.length >= 32)) assert.ok(!values.some((v) => v.includes(form)), 'no value holds the token');
  }
});
