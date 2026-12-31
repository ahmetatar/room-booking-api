import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertStatus } from '../../helpers/expect.ts';

test('the hours are 08:00 to 18:00 until someone changes them', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const { opensAt, closesAt } = assertStatus(await app.send('GET', '/settings'), 200);
  assert.deepEqual({ opensAt, closesAt }, { opensAt: '08:00', closesAt: '18:00' });
});
