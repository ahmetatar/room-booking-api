import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { newUser, signIn } from '../../helpers/users.ts';

test('signing out ends only that session', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const { headers: first, email } = await newUser(app, 'Ada');
  const second = await signIn(app, email);
  assert.equal(assertStatus(await app.send('DELETE', '/sessions/current', undefined, first), 204), null);
  for (const again of [false, true]) {
    if (again) {
      await app.stop();
      app = await startApp({ databasePath });
    }
    assertError(await app.send('GET', '/me', undefined, first), 401);
    assertError(await app.send('DELETE', '/sessions/current', undefined, first), 401);
    assertStatus(await app.send('GET', '/me', undefined, second), 200);
  }
  assertError(await app.send('DELETE', '/sessions/current'), 401);
});
