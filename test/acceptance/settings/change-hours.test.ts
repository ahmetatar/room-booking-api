import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';

test('changed hours stay, also after a restart', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const hours = async (method: string, body?: object) => {
    const { opensAt, closesAt } = assertStatus(await app.send(method, '/settings', body), 200);
    return [opensAt, closesAt];
  };
  assert.deepEqual(await hours('PATCH', { opensAt: '07:30', closesAt: '24:00' }), ['07:30', '24:00']);
  assert.deepEqual(await hours('PATCH', { closesAt: '20:15' }), ['07:30', '20:15']);
  assert.deepEqual(await hours('PATCH', {}), ['07:30', '20:15']);
  assert.deepEqual(await hours('GET'), ['07:30', '20:15']);
  await app.stop();
  app = await startApp({ databasePath });
  assert.deepEqual(await hours('GET'), ['07:30', '20:15']);
});
