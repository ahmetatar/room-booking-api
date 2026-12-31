import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { type TestApp, startApp } from '../helpers/app.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';

let app: TestApp;
beforeEach(async () => { app = await startApp(); });
afterEach(() => app.stop());

test('accepts the first and the last minute of the day', async () => {
  const body = assertStatus(await app.send('PATCH', '/settings', { opensAt: '00:00', closesAt: '00:01' }), 200);
  assert.deepEqual(body, { opensAt: '00:00', closesAt: '00:01' });
  assertStatus(await app.send('PATCH', '/settings', { opensAt: '23:59', closesAt: '24:00' }), 200);
});

test('refuses a body that is no object of settings', async () => {
  for (const wrong of [undefined, [], [{ opensAt: '09:00' }]]) assertError(await app.send('PATCH', '/settings', wrong), 400, JSON.stringify(wrong));
});

test('refuses a field named __proto__', async () => {
  const response = await fetch(`${app.url}/settings`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"__proto__": 1}' });
  assert.equal(response.status, 400);
});
