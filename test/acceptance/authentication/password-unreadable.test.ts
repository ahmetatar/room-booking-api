import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile, storedValues } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { PASSWORD } from '../../helpers/users.ts';

test('the password cannot be read from the database', async (t) => {
  const databasePath = databaseFile(t);
  const app = await startApp({ databasePath });
  t.after(() => app.stop());
  for (const name of ['Ada', 'Bob']) assertStatus(await app.send('POST', '/users', { email: `${name}@example.com`, name, password: PASSWORD }), 201);
  const values = storedValues(databasePath);
  assert.ok(values.some((v) => v.includes('ada@example.com')), 'the account is in the database');
  for (const form of [PASSWORD, Buffer.from(PASSWORD).toString('base64'), Buffer.from(PASSWORD).toString('hex')]) {
    assert.ok(!values.some((v) => v.includes(form)), 'no value holds the password');
  }
  // settings of the hash may be the same for both, the hash itself may not
  const long = values.filter((v) => v.length >= 32).map((v) => v.toString('hex'));
  assert.deepEqual(long.filter((v, i) => long.indexOf(v) !== i), [], 'the same password is not stored the same way twice');
});
