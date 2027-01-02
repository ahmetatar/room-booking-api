import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertError } from '../../helpers/expect.ts';
import { managersFor } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('the first account is a manager, the next ones are not', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const bob = await newUser(app, 'Bob');
  const check = async (when: string) => {
    assert.deepEqual(await managersFor(app, ada), [{ id: ada.id, email: 'ada@example.com', name: 'Ada' }], when);
    assertError(await app.send('GET', '/managers', undefined, bob.headers), 403, when);
    assertError(await app.send('GET', '/managers'), 401, when);
    assertError(await app.send('GET', '/managers', undefined, { authorization: 'Bearer x' }), 401, when);
  };
  await check('at first');
  await app.stop();
  app = await startApp({ databasePath });
  await check('after a restart');
});
