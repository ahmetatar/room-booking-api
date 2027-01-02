import type { DatabaseSync } from 'node:sqlite';
import { COLUMNS, toUser, type User } from '../authentication/service.ts';

export function isManager(db: DatabaseSync, userId: number): boolean {
  return db.prepare('SELECT 1 FROM managers WHERE user_id = ?').get(userId) !== undefined;
}

/** Every manager, by `id`. */
export function listManagers(db: DatabaseSync): User[] {
  return db.prepare(`SELECT ${COLUMNS} FROM users WHERE id IN (SELECT user_id FROM managers) ORDER BY id`).all().map(toUser);
}
