import type { DatabaseSync } from 'node:sqlite';
import { HttpError } from '../../shared/errors.ts';

export interface Settings {
  /** 'HH:MM' */
  opensAt: string;
  /** 'HH:MM', up to '24:00'; always later than `opensAt`. */
  closesAt: string;
}

/** SQLite's extended result code for a CHECK that failed. */
const CHECK_FAILED = 275;

export function readSettings(db: DatabaseSync): Settings {
  const row = db.prepare('SELECT opens_at, closes_at FROM settings').get()!;
  return { opensAt: String(row.opens_at), closesAt: String(row.closes_at) };
}

/** Changes what is given, in one statement, and returns all settings as they are now. */
export function changeSettings(db: DatabaseSync, { opensAt, closesAt }: Partial<Settings>): Settings {
  try {
    db.prepare('UPDATE settings SET opens_at = coalesce(?, opens_at), closes_at = coalesce(?, closes_at)')
      .run(opensAt ?? null, closesAt ?? null);
  } catch (error) {
    if (error instanceof Error && 'errcode' in error && error.errcode === CHECK_FAILED) {
      throw new HttpError(400, 'closesAt must be later than opensAt');
    }
    throw error;
  }
  return readSettings(db);
}
