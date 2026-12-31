import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../helpers/app.ts';
import { clockAt } from '../helpers/clock.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';

test('title and text are read back as sent, and their limits count characters', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const body = { title: '😀'.repeat(100), text: "a\u0000b'; DROP TABLE announcements; --" };
  const made = assertStatus(await app.send('POST', '/announcements', body), 201);
  assert.deepEqual({ title: made.title, text: made.text }, body);
  assert.deepEqual(assertStatus(await app.send('GET', '/announcements'), 200), { announcements: [made] });
});

test('refuses half of a surrogate pair, and a body that is no object', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  for (const wrong of [undefined, [], { title: 'a\ud800', text: 'b' }, { title: 'a', text: '\udc00' }]) {
    assertError(await app.send('POST', '/announcements', wrong), 400, JSON.stringify(wrong));
  }
});

test('the newest is first also when the clock went back', async (t) => {
  const clock = clockAt('2027-01-04T08:00:00.000Z');
  const app = await startApp({ now: clock.now });
  t.after(() => app.stop());
  const publish = async (title: string) => assertStatus(await app.send('POST', '/announcements', { title, text: 'Text' }), 201);
  const later = await publish('Later');
  clock.set('2027-01-04T07:00:00.000Z');
  const earlier = await publish('Earlier');
  assert.deepEqual(assertStatus(await app.send('GET', '/announcements'), 200), { announcements: [later, earlier] });
});
