import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { TestContext } from 'node:test';

/** The path of a new database file, which goes away after the test. */
export function databaseFile(t: TestContext) {
  const folder = mkdtempSync(join(tmpdir(), 'room-booking-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return join(folder, 'test.db');
}

/** Every value in every table of a database file, as bytes. */
export function storedValues(path: string): Buffer[] {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all().map((t) => String(t.name));
    return tables.flatMap((name) => db.prepare(`SELECT * FROM "${name}"`).all())
      .flatMap((row) => Object.values(row))
      .map((value) => (value instanceof Uint8Array ? Buffer.from(value) : Buffer.from(String(value))));
  } finally {
    db.close();
  }
}
