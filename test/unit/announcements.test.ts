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

test('an end is kept to the millisecond, and compared as kept', async (t) => {
  const app = await startApp({ now: clockAt('2027-01-04T07:00:00.000Z').now });
  t.after(() => app.stop());
  const publish = (expiresAt: string) => app.send('POST', '/announcements', { title: 'Lift', text: 'Text', expiresAt });
  assertError(await publish('2027-01-04T07:00:00.0009Z'), 400);
  assert.equal(assertStatus(await publish('2027-01-04T07:00:00.0019Z'), 201).expiresAt, '2027-01-04T07:00:00.001Z');
});

test('an end whose UTC year has no four digits is refused', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const publish = (expiresAt: string) => app.send('POST', '/announcements', { title: 'Lift', text: 'Text', expiresAt });
  assertError(await publish('9999-12-31T23:00:00-05:00'), 400);
  assertStatus(await publish('9999-12-31T23:59:59.999Z'), 201);
});
