import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { appoint, managersFor, removeManager } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('a manager who was removed is none any more', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  assertStatus(await appoint(app, ada, bob.email), 201);
  const removed = await removeManager(app, bob, ada.id);
  assert.equal(assertStatus(removed, 204), null);
  const check = async (when: string) => {
    assertError(await app.send('GET', '/managers', undefined, ada.headers), 403, when);
    assertStatus(await app.send('GET', '/me', undefined, ada.headers), 200, when);
    assert.deepEqual((await managersFor(app, bob)).map((m) => m.id), [bob.id], when);
  };
  await check('at once');
  await app.stop();
  app = await startApp({ databasePath });
  await check('after a restart');
  const cem = await newUser(app, 'Cem');
  await check('after another account was created');
  for (const id of [ada.id, cem.id, 9999, 'abc', `${bob.id}.0`, `+${bob.id}`]) assertError(await removeManager(app, bob, id), 404, `remove ${id}`);
  assertStatus(await appoint(app, bob, ada.email), 201);
  assert.deepEqual((await managersFor(app, ada)).map((m) => m.id), [ada.id, bob.id]);
});
