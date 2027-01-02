import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';
import { appoint, managersFor, removeManager } from '../../helpers/managers.ts';
import { newUser } from '../../helpers/users.ts';

test('one manager always remains', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const ada = await newUser(app, 'Ada');
  const bob = await newUser(app, 'Bob');
  assertError(await removeManager(app, ada, ada.id), 409, 'the only one');
  assert.deepEqual((await managersFor(app, ada)).map((m) => m.id), [ada.id]);
  let [remaining, other] = [ada, bob];
  // several times: the more often it is tried, the smaller the gap between check and write that shows
  for (let round = 1; round <= 10; round += 1) {
    assertStatus(await appoint(app, remaining, other.email), 201, `round ${round}`);
    const both = [ada, bob];
    const answers = await Promise.all(both.map((user) => removeManager(app, user, user.id)));
    assert.deepEqual(answers.map((a) => a.status).sort(), [204, 409], `round ${round}`);
    const stays = answers.findIndex((a) => a.status === 409);
    assertError(answers[stays]!, 409);
    [remaining, other] = [both[stays]!, both[1 - stays]!];
    assert.deepEqual((await managersFor(app, remaining)).map((m) => m.id), [remaining.id], `round ${round}`);
  }
});
