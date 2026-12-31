import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { type TestApp, startApp } from '../helpers/app.ts';
import { assertError, assertStatus } from '../helpers/expect.ts';

let app: TestApp;
beforeEach(async () => { app = await startApp(); });
afterEach(() => app.stop());

const add = (name: string) => app.send('POST', '/rooms', { name, capacity: 8 });

test('a name is read back as it was sent, whatever characters it has', async () => {
  for (const name of ['a\u0000b', 'a', '😀'.repeat(60), "'; DROP TABLE rooms; --"]) {
    const room = assertStatus(await add(name), 201, name);
    assert.equal(room.name, name);
    assert.deepEqual(assertStatus(await app.send('GET', `/rooms/${room.id}`), 200), room);
  }
});

test('refuses half of a surrogate pair, and a body that was not sent', async () => {
  assertError(await add('a\ud800'), 400);
  assertError(await app.send('POST', '/rooms'), 400);
});

test('one name sent many times at once gives one room', async () => {
  const statuses = (await Promise.all(Array.from({ length: 10 }, () => add('Fuji')))).map((answer) => answer.status);
  assert.deepEqual(statuses.sort(), [201, ...Array<number>(9).fill(409)]);
});

test('an id that is too large to be a number of a room is a 404', async () => {
  assertStatus(await add('Fuji'), 201);
  for (const id of ['0', '9'.repeat(30), '9'.repeat(400), '١']) assertError(await app.send('GET', `/rooms/${encodeURIComponent(id)}`), 404, id);
});

test("the list follows JavaScript's order, also above U+FFFF, and ignores query parameters", async () => {
  // In UTF-8 bytes U+FF21 comes before U+1F600; in JavaScript's UTF-16 units it comes after.
  for (const name of ['\uff21', '😀', 'b', 'a\u0000c', 'a\u0000B']) assertStatus(await add(name), 201, name);
  const { rooms } = assertStatus(await app.send('GET', '/rooms?sort=capacity&minCapacity=100'), 200) as { rooms: { name: string }[] };
  assert.deepEqual(rooms.map((room) => room.name), ['a\u0000B', 'a\u0000c', 'b', '😀', '\uff21']);
});
