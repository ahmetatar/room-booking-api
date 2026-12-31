import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('a wrong time zone refuses the whole change', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const timeZone of ['Mars/Base', '+03:00', 'europe/istanbul', ' UTC', '', null, 3]) {
    assertError(await app.send('PATCH', '/settings', { opensAt: '09:00', timeZone }), 400, String(timeZone));
  }
  assert.deepEqual(assertStatus(await app.send('GET', '/settings'), 200), { opensAt: '08:00', closesAt: '18:00', timeZone: 'UTC' });
});
