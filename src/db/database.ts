import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS = join(import.meta.dirname, 'migrations');

/** Opens the database and brings its schema up to date. */
export function openDatabase(path: string, migrations = MIGRATIONS): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db, migrations);
  return db;
}

/** Runs every .sql file that this database has not had yet, by name, each in a transaction. */
function migrate(db: DatabaseSync, folder: string) {
  db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY) STRICT');
  const done = new Set(db.prepare('SELECT name FROM migrations').all().map((row) => row.name));
  for (const name of readdirSync(folder).filter((f) => f.endsWith('.sql') && !done.has(f)).sort()) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(readFileSync(join(folder, name), 'utf8'));
      db.prepare('INSERT INTO migrations (name) VALUES (?)').run(name);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`migration ${name} failed`, { cause: error });
    }
  }
}
