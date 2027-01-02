import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase } from '../../src/db/database.ts';
import { addUser } from '../../src/modules/authentication/service.ts';
import { appointManager, isManager, listManagers, removeManager } from '../../src/modules/managers/service.ts';
import { startApp } from '../helpers/app.ts';
import { databaseFile } from '../helpers/database.ts';
import { assertError } from '../helpers/expect.ts';
import { appoint, managersFor } from '../helpers/managers.ts';
import { PASSWORD, signIn } from '../helpers/users.ts';

const account = (name: string) => ({ email: `${name}@example.com`, name, password: PASSWORD });

test('the first account stays no manager once it was removed, also after a restart and another account', async (t) => {
  const path = databaseFile(t);
  let db = openDatabase(path);
  const ada = (await addUser(db, account('ada')))!;
  assert.deepEqual(listManagers(db), [ada]);
  db.prepare('DELETE FROM managers').run();
  db.close();
  db = openDatabase(path);
  const bob = (await addUser(db, account('bob')))!;
  assert.deepEqual([isManager(db, ada.id), isManager(db, bob.id)], [false, false]);
  db.close();
});

test('a sign-up that is refused makes no manager, and a name is answered as it was sent', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  assertError(await app.send('POST', '/users', { ...account('ada'), password: 'short' }), 400);
  const name = 'a\u0000b';
  const { id } = (await app.send('POST', '/users', { ...account('ada'), name })).body;
  const ada = { id, headers: await signIn(app, 'ada@example.com') };
  assertError(await app.send('POST', '/users', account('ada')), 409);
  assert.deepEqual(await managersFor(app, ada), [{ id, email: 'ada@example.com', name }]);
});

test('an email that only begins like an account has none', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  await app.send('POST', '/users', account('ada'));
  await app.send('POST', '/users', account('bob'));
  const ada = { headers: await signIn(app, 'ada@example.com') };
  for (const email of ['bob@example.com\u0000x', 'bob@example.com\ud800']) assertError(await appoint(app, ada, email), 404, JSON.stringify(email));
});

test('of two connections to one database, the second cannot remove the manager who is left', async (t) => {
  const path = databaseFile(t);
  const [first, second] = [openDatabase(path), openDatabase(path)];
  const ada = (await addUser(first, account('ada')))!;
  const bob = (await addUser(first, account('bob')))!;
  appointManager(first, bob.email);
  assert.equal(removeManager(first, ada.id), 'removed');
  assert.equal(removeManager(second, bob.id), 'the only one');
  assert.equal(removeManager(second, ada.id), 'no manager');
  assert.deepEqual(listManagers(second), [bob]);
  first.close();
  second.close();
});
