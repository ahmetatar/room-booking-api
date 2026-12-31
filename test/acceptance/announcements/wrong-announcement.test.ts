import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('wrong input publishes nothing', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const right = { title: 'Lift', text: 'Out of order.' };
  for (const wrong of [
    { title: undefined }, { title: '   ' }, { title: 'x'.repeat(101) }, { title: 5 },
    { text: undefined }, { text: ' ' }, { text: 'x'.repeat(2001) }, { author: 'Ada' },
  ]) assertError(await app.send('POST', '/announcements', { ...right, ...wrong }), 400, JSON.stringify(wrong));
  assert.deepEqual(assertStatus(await app.send('GET', '/announcements'), 200), { announcements: [] });
  assertStatus(await app.send('POST', '/announcements', { title: 'x'.repeat(100), text: 'x'.repeat(2000) }), 201);
});
