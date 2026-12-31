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

test("the list follows JavaScript's order, also above U+FFFF, and ignores other query parameters", async () => {
  // In UTF-8 bytes U+FF21 comes before U+1F600; in JavaScript's UTF-16 units it comes after.
  for (const name of ['\uff21', '😀', 'b', 'a\u0000c', 'a\u0000B']) assertStatus(await add(name), 201, name);
  const { rooms } = assertStatus(await app.send('GET', '/rooms?color=blue'), 200) as { rooms: { name: string }[] };
  assert.deepEqual(rooms.map((room) => room.name), ['a\u0000B', 'a\u0000c', 'b', '😀', '\uff21']);
});

test('a name is compared by the steps of the spec, and no further', async () => {
  // Capital I with a dot becomes i and U+0307, also when the two were sent apart.
  for (const [first, second] of [['I\u0307zmir', 'izmir'], ['ırmak', 'I\u0307RMAK'], ['Ì', 'i\u0300'], ['Å', 'a\u030a']] as const) {
    assertStatus(await add(first), 201, first);
    assertError(await add(second), 409, second);
  }
  // The dot goes only from an i, and other marks and look-alike forms stay apart.
  for (const name of ['z', 'ż', 'Cagri', 'Çağrı', 'fi', 'ﬁ']) assertStatus(await add(name), 201, name);
});

test('a minimum capacity counts by its value, however it is written and however long', async () => {
  assertStatus(await add('Fuji'), 201);
  for (const [digits, count] of [['008', 1], ['9', 0], ['9'.repeat(400), 0]] as const) {
    assert.equal(assertStatus(await app.send('GET', `/rooms?minCapacity=${digits}`), 200, digits).rooms.length, count, digits);
  }
  for (const query of ['minCapacity=000', 'minCapacity', 'equipment', 'equipment=Screen', 'equipment=screen,%20phone']) {
    assertError(await app.send('GET', `/rooms?${query}`), 400, query);
  }
});

test('the filters count however many other parameters come before them', async () => {
  assertStatus(await add('Fuji'), 201);
  const others = 'a=1&'.repeat(1000);
  assert.deepEqual(assertStatus(await app.send('GET', `/rooms?${others}minCapacity=9`), 200).rooms, []);
  assert.deepEqual(assertStatus(await app.send('GET', `/rooms?${others}equipment=screen`), 200).rooms, []);
  for (const query of [`${others}minCapacity=0`, `${others}equipment=sofa`, `minCapacity=8&${others}minCapacity=9`]) {
    assertError(await app.send('GET', `/rooms?${query}`), 400, query.slice(-30));
  }
});

test('the orders by capacity and by name hold for names above U+FFFF, also after many other parameters', async () => {
  for (const [name, capacity] of [['\uff21', 8], ['😀', 8], ['b', 500], ['C', 1]] as const) {
    assertStatus(await app.send('POST', '/rooms', { name, capacity }), 201, name);
  }
  const orders = { name: ['b', 'C', '😀', '\uff21'], '-name': ['\uff21', '😀', 'C', 'b'], capacity: ['C', '😀', '\uff21', 'b'], '-capacity': ['b', '😀', '\uff21', 'C'] };
  for (const [sort, names] of Object.entries(orders)) {
    const { rooms } = assertStatus(await app.send('GET', `/rooms?${'a=1&'.repeat(1000)}sort=${sort}`), 200, sort) as { rooms: { name: string }[] };
    assert.deepEqual(rooms.map((room) => room.name), names, sort);
  }
  for (const query of ['sort', 'sort=%20name', 'sort=name,capacity', 'sort=+capacity']) assertError(await app.send('GET', `/rooms?${query}`), 400, query);
});
