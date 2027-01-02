import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { closeDay, closedDays, openDay } from '../../helpers/closed-days.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('a manager opens a day again', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const second = { date: '2027-01-02', reason: 'Bridge day' };
  assertStatus(await closeDay(app, ada, '2027-01-01', 'New Year'), 201);
  assertStatus(await closeDay(app, ada, second.date, second.reason), 201);
  assert.equal(assertStatus(await openDay(app, ada, '2027-01-01'), 204), null);
  assert.deepEqual(await closedDays(app), [second]);
  await app.stop();
  app = await startApp({ databasePath });
  assert.deepEqual(await closedDays(app), [second], 'after a restart');
  for (const date of ['2027-01-01', '2027-01-03', '2027-02-30', 'abc']) assertError(await openDay(app, ada, date), 404, date);
  assert.deepEqual(await closedDays(app), [second]);
  const again = { date: '2027-01-01', reason: 'Inventory' };
  assert.deepEqual(assertStatus(await closeDay(app, ada, again.date, again.reason), 201), again);
  assert.deepEqual(await closedDays(app), [again, second]);
});
