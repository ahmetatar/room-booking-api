import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { property } from '../../helpers/property.ts';

const time = fc.integer({ min: 0, max: 24 * 60 - 1 })
  .map((n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`);
const change = fc.oneof(
  fc.record({ opensAt: time, closesAt: time }, { noNullPrototype: true }),
  fc.record({ opensAt: time }, { noNullPrototype: true }),
  fc.record({ closesAt: time }, { noNullPrototype: true }),
  time.map((same) => ({ opensAt: same, closesAt: same })),
);

test('hours are accepted only when the office closes after it opens', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  await fc.assert(fc.asyncProperty(change, async (sent) => {
    const before = { opensAt: '08:00', closesAt: '18:00' };
    assertStatus(await app.send('PATCH', '/settings', before), 200);
    const after = { ...before, ...sent };
    const inOrder = after.opensAt < after.closesAt;
    const answer = await app.send('PATCH', '/settings', sent);
    if (inOrder) assertStatus(answer, 200);
    else assertError(answer, 400);
    const { opensAt, closesAt } = assertStatus(await app.send('GET', '/settings'), 200);
    assert.deepEqual({ opensAt, closesAt }, inOrder ? after : before);
  }), property);
});
