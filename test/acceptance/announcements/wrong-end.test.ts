import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('an end that is not later than now is refused, and so is one that is no time', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const publish = (expiresAt: unknown) => app.send('POST', '/announcements', { title: 'Lift', text: 'Text', expiresAt });
  for (const wrong of [
    '2027-01-04T07:00:00.000Z', '2027-01-04T06:59:00Z', '2027-01-04T09:30:00+03:00', '2027-01-05', '2027-02-30T10:00:00Z', '2027-01-05T10:00:00',
    '2027-01-05T24:30:00Z', '2027-01-05T10:00Z', 'tomorrow', '', 1830000000000,
  ]) assertError(await publish(wrong), 400, String(wrong));
  assert.deepEqual(assertStatus(await app.send('GET', '/announcements'), 200), { announcements: [] });
  assertStatus(await publish('2027-01-04T07:00:00.001Z'), 201);
});
