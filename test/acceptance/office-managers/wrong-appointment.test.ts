import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { appoint, managersFor } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('whom a manager cannot appoint', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  for (const email of ['nobody@example.com', 'bob', '']) assertError(await appoint(app, ada, email), 404, JSON.stringify(email));
  for (const email of [ada.email, 'ADA@example.com']) assertError(await appoint(app, ada, email), 409, email);
  for (const wrong of [{}, { email: 2 }, { email: null }, { email: [bob.email] }, { id: bob.id }, { email: bob.email, role: 'manager' }]) {
    assertError(await app.send('POST', '/managers', wrong, ada.headers), 400, JSON.stringify(wrong));
  }
  assert.deepEqual((await managersFor(app, ada)).map((m) => m.id), [ada.id]);
  assertStatus(await appoint(app, ada, bob.email), 201);
  assertError(await appoint(app, ada, bob.email), 409, 'a second time');
});
