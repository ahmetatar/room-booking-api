import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { appoint, managersFor } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('a manager appoints another', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const [ada, cem, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Cem'), await newUser(app, 'Bob')];
  const account = { ada: { id: ada.id, email: 'ada@example.com', name: 'Ada' }, cem: { id: cem.id, email: 'cem@example.com', name: 'Cem' }, bob: { id: bob.id, email: 'bob@example.com', name: 'Bob' } };
  assert.deepEqual(assertStatus(await appoint(app, ada, ' BOB@Example.com '), 201), account.bob);
  assert.deepEqual(await managersFor(app, bob), [account.ada, account.bob]);
  assert.deepEqual(assertStatus(await appoint(app, bob, 'cem@example.com'), 201), account.cem);
  for (const user of [ada, bob, cem]) assert.deepEqual(await managersFor(app, user), [account.ada, account.cem, account.bob]);
  await app.stop();
  app = await startApp({ databasePath });
  for (const user of [ada, bob, cem]) assert.deepEqual(await managersFor(app, user), [account.ada, account.cem, account.bob], 'after a restart');
});
