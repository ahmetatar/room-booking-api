import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { closeDay, closedDays } from '../../helpers/closed-days.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('a wrong day is not closed', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const right = { date: '2027-01-05', reason: 'Holiday' };
  for (const wrong of [
    { date: '2027-02-29' }, { date: '2027-04-31' }, { date: '2027-13-01' }, { date: '2027-00-10' }, { date: '2027-01-00' }, { date: '2027-1-5' }, { date: '20270105' },
    { date: '2027-01-05T00:00:00Z' }, { date: ' 2027-01-05' }, { date: '05.01.2027' }, { date: '' }, { date: 20270105 }, { date: null }, { date: undefined },
    { reason: '' }, { reason: '   ' }, { reason: 'x'.repeat(101) }, { reason: 'half \ud800' }, { reason: 5 }, { reason: null }, { reason: undefined }, { room: 1 },
  ]) assertError(await app.send('POST', '/closed-days', { ...right, ...wrong }, ada.headers), 400, JSON.stringify(wrong));
  assert.deepEqual(await closedDays(app), []);
  const leapDay = { date: '2028-02-29', reason: '🎉'.repeat(100) };
  assert.deepEqual(assertStatus(await closeDay(app, ada, leapDay.date, leapDay.reason), 201), leapDay);
  assertError(await closeDay(app, ada, leapDay.date, 'Another reason'), 409);
  assert.deepEqual(await closedDays(app), [leapDay]);
});
