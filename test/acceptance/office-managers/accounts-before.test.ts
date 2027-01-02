import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { openDatabase } from '../../../src/db/database.ts';
import { hashPassword } from '../../../src/modules/authentication/password.ts';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertError } from '../../helpers/expect.ts';
import { managersFor } from '../../helpers/managers.ts';
import { PASSWORD, newUser, signIn } from '../../helpers/users.ts';

const MIGRATIONS = join(import.meta.dirname, '../../../src/db/migrations');
/** The number of the last migration there was before this feature. */
const LAST_BEFORE = '005';

/** A database file as the product left it before this feature, with two accounts, the older one written last. */
async function databaseFromBefore(t: TestContext) {
  const path = databaseFile(t);
  const migrations = join(dirname(path), 'migrations');
  mkdirSync(migrations);
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql') && f.slice(0, 3) <= LAST_BEFORE)) {
    copyFileSync(join(MIGRATIONS, name), join(migrations, name));
  }
  const db = openDatabase(path, migrations);
  const add = db.prepare('INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)');
  add.run(7, 'bob@example.com', 'Bob', await hashPassword(PASSWORD));
  add.run(3, 'ada@example.com', 'Ada', await hashPassword(PASSWORD));
  db.close();
  return path;
}

test('a product that has accounts already gets its oldest as the manager', async (t) => {
  const app = await startApp({ databasePath: await databaseFromBefore(t) });
  t.after(() => app.stop());
  const cem = await newUser(app, 'Cem');
  const [ada, bob] = [await signIn(app, 'ada@example.com'), await signIn(app, 'bob@example.com')];
  assert.deepEqual(await managersFor(app, { headers: ada }), [{ id: 3, email: 'ada@example.com', name: 'Ada' }]);
  assertError(await app.send('GET', '/managers', undefined, bob), 403, 'Bob');
  assertError(await app.send('GET', '/managers', undefined, cem.headers), 403, 'Cem');
});
