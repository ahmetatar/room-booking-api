import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type TestApp, startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertStatus } from '../../helpers/expect.ts';

const titles = async (app: TestApp): Promise<string[]> =>
  assertStatus(await app.send('GET', '/announcements'), 200).announcements.map((a: { title: string }) => a.title);

test('the end may have any offset', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const made = assertStatus(await app.send('POST', '/announcements', { title: 'Lift', text: 'Text', expiresAt: '2027-01-04T12:00:00+03:00' }), 201);
  assert.equal(made.expiresAt, '2027-01-04T09:00:00.000Z');
  assert.deepEqual(assertStatus(await app.send('GET', '/announcements'), 200), { announcements: [made] });
  clock.set('2027-01-04T08:59:59.999Z');
  assert.deepEqual(await titles(app), ['Lift']);
  clock.set('2027-01-04T09:00:00.000Z');
  assert.deepEqual(await titles(app), []);
});
