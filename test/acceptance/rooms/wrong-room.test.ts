import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('wrong input adds no room', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const right = { name: 'Fuji', capacity: 8, equipment: ['screen'] };
  for (const wrong of [
    { name: undefined }, { name: '   ' }, { name: 'x'.repeat(61) }, { name: 7 },
    { capacity: undefined }, { capacity: 0 }, { capacity: 501 }, { capacity: 2.5 }, { capacity: '8' },
    { equipment: ['sofa'] }, { equipment: 'screen' }, { equipment: null }, { floor: 3 },
  ]) assertError(await app.send('POST', '/rooms', { ...right, ...wrong }), 400, JSON.stringify(wrong));
  assert.equal(assertStatus(await app.send('POST', '/rooms', right), 201).name, 'Fuji');
  assert.equal(assertStatus(await app.send('POST', '/rooms', { ...right, name: ` ${'x'.repeat(60)} `, capacity: 1 }), 201).name.length, 60);
});
