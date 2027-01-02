import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { closeDay, closedDays, openDay } from '../../helpers/closed-days.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { appoint, removeManager } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('only a manager closes or opens a day', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const [ada, bob] = [await newUser(app, 'Ada'), await newUser(app, 'Bob')];
  const newYear = { date: '2027-01-01', reason: 'New Year' };
  assertStatus(await closeDay(app, ada, newYear.date, newYear.reason), 201);
  const requests: [string, string, unknown?][] = [
    ['POST', '/closed-days', { date: '2027-01-02', reason: 'Holiday' }], ['POST', '/closed-days', newYear], ['POST', '/closed-days', {}],
    ['DELETE', '/closed-days/2027-01-01'], ['DELETE', '/closed-days/2027-01-02'], ['DELETE', '/closed-days/abc'],
  ];
  const refused = async (when: string) => {
    for (const [method, path, body] of requests) {
      const what = `${when}: ${method} ${path} ${JSON.stringify(body)}`;
      assertError(await app.send(method, path, body, bob.headers), 403, what);
      assertError(await app.send(method, path, body), 401, what);
      assertError(await app.send(method, path, body, { authorization: 'Bearer x' }), 401, what);
    }
    assert.deepEqual(await closedDays(app), [newYear], when);
  };
  await refused('before he is a manager');
  assertStatus(await appoint(app, ada, bob.email), 201);
  assertStatus(await closeDay(app, bob, '2027-01-02'), 201);
  assertStatus(await openDay(app, bob, '2027-01-02'), 204);
  assertStatus(await removeManager(app, ada, bob.id), 204);
  await refused('after he was one');
});
