import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type TestApp, startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertStatus } from '../../helpers/expect.ts';

const titles = async (app: TestApp): Promise<string[]> =>
  assertStatus(await app.send('GET', '/announcements'), 200).announcements.map((a: { title: string }) => a.title);

test('an announcement is listed until it expires', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const publish = async (body: object) => assertStatus(await app.send('POST', '/announcements', { text: 'Text', ...body }), 201);
  assert.equal((await publish({ title: 'Ends', expiresAt: '2027-01-04T09:00:00Z' })).expiresAt, '2027-01-04T09:00:00.000Z');
  assert.equal((await publish({ title: 'Stays' })).expiresAt, null);
  assert.equal((await publish({ title: 'Stays too', expiresAt: null })).expiresAt, null);
  clock.set('2027-01-04T08:59:59.999Z');
  assert.deepEqual(await titles(app), ['Stays too', 'Stays', 'Ends']);
  for (const later of ['2027-01-04T09:00:00.000Z', '2028-01-04T07:00:00.000Z']) {
    clock.set(later);
    assert.deepEqual(await titles(app), ['Stays too', 'Stays'], later);
  }
});
