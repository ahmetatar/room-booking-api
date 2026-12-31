import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('a time that is not one is refused, and so is an unknown field', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const wrong of [
    { opensAt: '8:00' }, { opensAt: '08:60' }, { opensAt: '24:00' }, { opensAt: 8 }, { opensAt: null }, { opensAt: '' }, { opensAt: '08:00:00' },
    { closesAt: '24:01' }, { closesAt: '25:00' }, { closesAt: ' 18:00' }, { closesAt: '00:00' }, { closesAt: '17:0' },
    { opensAt: '09:00', lunchAt: '12:00' },
  ]) assertError(await app.send('PATCH', '/settings', wrong), 400, JSON.stringify(wrong));
  const { opensAt, closesAt } = assertStatus(await app.send('GET', '/settings'), 200);
  assert.deepEqual({ opensAt, closesAt }, { opensAt: '08:00', closesAt: '18:00' });
});
