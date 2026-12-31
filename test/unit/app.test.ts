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

test('answers a request that cannot be read with a 4xx, not a 500', async () => {
  const send = async (body: string, type: string) => {
    const response = await fetch(`${app.url}/health`, { method: 'POST', headers: { 'content-type': type }, body });
    return [response.status, await response.json()];
  };
  assert.deepEqual(await send(JSON.stringify('x'.repeat(200_000)), 'application/json'), [413, { error: 'payload too large' }]);
  assert.deepEqual(await send('{}', 'application/json; charset=foo'), [415, { error: 'unsupported media type' }]);
});
