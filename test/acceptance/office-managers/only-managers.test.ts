import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError } from '../../helpers/expect.ts';
import { managersFor } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('only a manager appoints or removes', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const requests: [string, string, unknown?][] = [
    ['POST', '/managers', { email: bob.email }], ['POST', '/managers', { email: ada.email }], ['POST', '/managers', { email: 'nobody@example.com' }], ['POST', '/managers', {}],
    ['DELETE', `/managers/${ada.id}`], ['DELETE', `/managers/${bob.id}`], ['DELETE', '/managers/9999'], ['DELETE', '/managers/abc'],
  ];
  for (const [method, path, body] of requests) {
    const what = `${method} ${path} ${JSON.stringify(body)}`;
    assertError(await app.send(method, path, body, bob.headers), 403, what);
    assertError(await app.send(method, path, body), 401, what);
    assertError(await app.send(method, path, body, { authorization: 'Bearer x' }), 401, what);
  }
  assert.deepEqual((await managersFor(app, ada)).map((m) => m.id), [ada.id]);
});
