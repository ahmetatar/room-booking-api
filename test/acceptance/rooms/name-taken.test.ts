import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('a name can be taken once, whatever its case', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const add = (name: string) => app.send('POST', '/rooms', { name, capacity: 8 });
  assertStatus(await add('Öykü'), 201);
  for (const same of ['Öykü', 'ÖYKÜ', ' öykü ']) assertError(await add(same), 409, same);
  assert.equal(assertStatus(await add('Öykü 2'), 201).name, 'Öykü 2');
});
