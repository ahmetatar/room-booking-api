import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { clockAt } from '../../helpers/clock.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';

test('announcements are listed, the newest first', async (t) => {
  const clock = clockAt('2027-01-04T07:00:00.000Z');
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath, now: clock.now });
  t.after(() => app.stop());
  const list = async () => assertStatus(await app.send('GET', '/announcements'), 200).announcements;
  assert.deepEqual(await list(), []);
  const publish = async (title: string) => {
    const made = assertStatus(await app.send('POST', '/announcements', { title: ` ${title} `, text: ' Out of order. ' }), 201);
    const { id, text, publishedAt } = made;
    assert.ok(Number.isInteger(id));
    assert.deepEqual({ title: made.title, text, publishedAt }, { title, text: 'Out of order.', publishedAt: clock.now().toISOString() });
    return made;
  };
  const lift = await publish('Lift');
  clock.set('2027-01-04T08:00:00.000Z');
  const party = await publish('Party');
  const heating = await publish('Heating');
  assert.deepEqual(await list(), [heating, party, lift]);
  await app.stop();
  app = await startApp({ databasePath, now: clock.now });
  assert.deepEqual(await list(), [heating, party, lift]);
});
