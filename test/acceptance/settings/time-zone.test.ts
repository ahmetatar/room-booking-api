import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';

test('the time zone is UTC until it is changed, and stays changed after a restart', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const hours = { opensAt: '07:30', closesAt: '19:00' };
  assert.deepEqual(assertStatus(await app.send('PATCH', '/settings', hours), 200), { ...hours, timeZone: 'UTC' });
  const changed = { ...hours, timeZone: 'Europe/Istanbul' };
  assert.deepEqual(assertStatus(await app.send('PATCH', '/settings', { timeZone: 'Europe/Istanbul' }), 200), changed);
  await app.stop();
  app = await startApp({ databasePath });
  assert.deepEqual(assertStatus(await app.send('GET', '/settings'), 200), changed);
  assert.deepEqual(assertStatus(await app.send('PATCH', '/settings', { timeZone: 'UTC' }), 200), { ...hours, timeZone: 'UTC' });
});
