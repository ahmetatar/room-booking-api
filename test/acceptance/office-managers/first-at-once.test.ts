import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertStatus } from '../../helpers/expect.ts';
import { newUser } from '../../helpers/users.ts';

test('of first accounts at once, one is the manager', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const users = await Promise.all(Array.from({ length: 8 }, (_, i) => newUser(app, `User${i}`)));
  const answers = await Promise.all(users.map(async (user) => ({ user, answer: await app.send('GET', '/managers', undefined, user.headers) })));
  assert.deepEqual(answers.map(({ answer }) => answer.status).sort(), [200, ...Array.from({ length: 7 }, () => 403)]);
  const { user, answer } = answers.find((a) => a.answer.status === 200)!;
  assert.deepEqual(assertStatus(answer, 200).managers.map((m: { id: number }) => m.id), [user.id]);
});
