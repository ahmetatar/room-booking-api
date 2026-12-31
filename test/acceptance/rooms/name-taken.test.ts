import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../../helpers/app.ts';
import { assertError, assertStatus } from '../../helpers/expect.ts';

test('a name can be taken once, whatever its case, its kind of i and its combining marks', async (t) => {
  const app = await startApp();
  t.after(() => app.stop());
  const add = (name: string) => app.send('POST', '/rooms', { name, capacity: 8 });
  assertStatus(await add('Öykü'), 201);
  for (const same of ['Öykü', 'ÖYKÜ', ' öykü ']) assertError(await add(same), 409, same);
  assertError(await add('Öykü'.normalize('NFD')), 409, 'Öykü with combining marks');
  assertStatus(await add('ŞİŞLİ'), 201);
  for (const same of ['şişli', 'ŞIŞLI', 'şışlı', 'ŞİŞLİ'.toLowerCase(), 'ŞİŞLİ'.normalize('NFD')]) assertError(await add(same), 409, same);
  assertStatus(await add('IŞIK'), 201);
  for (const same of ['ışık', 'işik', 'İŞİK']) assertError(await add(same), 409, same);
  assert.equal(assertStatus(await add('Sisli'), 201).name, 'Sisli');
  assert.equal(assertStatus(await add('Öykü 2'), 201).name, 'Öykü 2');
});
