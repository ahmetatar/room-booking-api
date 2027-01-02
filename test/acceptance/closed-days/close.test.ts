import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { closeDay, closedDays } from '../../helpers/closed-days.ts';
import { databaseFile } from '../../helpers/database.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('everyone sees the days a manager closed', async (t) => {
  const databasePath = databaseFile(t);
  let app = await startApp({ databasePath });
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada'); // the first account is a manager
  assert.deepEqual(await closedDays(app), []);
  const last = { date: '2027-12-31', reason: 'Yılbaşı 🎉' };
  const newYear = { date: '2027-01-01', reason: 'New Year' };
  const past = { date: '2026-12-31', reason: 'Inventory' };
  assert.deepEqual(assertStatus(await closeDay(app, ada, last.date, last.reason), 201), last);
  assert.deepEqual(assertStatus(await closeDay(app, ada, newYear.date, ' New Year '), 201), newYear);
  assert.deepEqual(assertStatus(await closeDay(app, ada, past.date, past.reason), 201), past);
  assert.deepEqual(await closedDays(app), [past, newYear, last]);
  await app.stop();
  app = await startApp({ databasePath });
  assert.deepEqual(await closedDays(app), [past, newYear, last], 'after a restart');
});
