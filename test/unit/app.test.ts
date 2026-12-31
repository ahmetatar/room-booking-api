import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { type TestApp, startApp } from '../helpers/app.ts';

let app: TestApp;
beforeEach(async () => { app = await startApp(); });
afterEach(() => app.stop());

test('says that it can serve requests', async () => {
  const { status, body } = await app.send('GET', '/health');
  assert.equal(status, 200);
  assert.deepEqual(body, { status: 'ok' });
});

test('answers an unknown path and an unreadable body as JSON', async () => {
  const missing = await app.send('GET', '/nothing');
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, { error: 'not found' });

  const response = await fetch(`${app.url}/health`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'the body is not valid JSON' });
});
