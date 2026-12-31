import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { openDatabase } from '../../src/db/database.ts';

let folder: string;
beforeEach(() => { folder = mkdtempSync(join(tmpdir(), 'room-booking-')); });
afterEach(() => rmSync(folder, { recursive: true, force: true }));

const migration = (name: string, sql: string) => writeFileSync(join(folder, name), sql);
const open = () => openDatabase(join(folder, 'data', 'test.db'), folder);

test('runs each migration once, also one that sorts before those already run', () => {
  migration('002-b.sql', 'CREATE TABLE b (n INTEGER) STRICT; INSERT INTO b VALUES (1);');
  open().close();
  migration('001-a.sql', 'CREATE TABLE a (n INTEGER) STRICT;');
  const db = open();
  assert.equal(db.prepare('SELECT count(*) AS n FROM b').get()?.n, 1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM a').get()?.n, 0);
  db.close();
});

test('leaves nothing of a migration that fails', () => {
  migration('001-a.sql', 'CREATE TABLE a (n INTEGER) STRICT; INSERT INTO missing VALUES (1);');
  assert.throws(open, /migration 001-a\.sql failed/);
  migration('001-a.sql', 'CREATE TABLE a (n INTEGER) STRICT;');
  open().close();
});
