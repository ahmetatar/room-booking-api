import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('a session ends after 12 hours, used or not', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const { headers } = await newUser(app, 'Ada');
  const me = () => app.send('GET', '/me', undefined, headers);
  for (const time of ['2027-01-04T13:00:00.000Z', '2027-01-04T18:59:59.999Z']) {
    clock.set(time);
    assert.equal(assertStatus(await me(), 200, time).name, 'Ada');
  }
  clock.set('2027-01-04T19:00:00.000Z');
  assertError(await me(), 401);
  assertError(await app.send('DELETE', '/sessions/current', undefined, headers), 401);
});
