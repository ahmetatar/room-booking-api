import type { DatabaseSync } from 'node:sqlite';
import { COLUMNS, toUser, type User } from '../authentication/service.ts';

export function isManager(db: DatabaseSync, userId: number): boolean {
  return db.prepare('SELECT 1 FROM managers WHERE user_id = ?').get(userId) !== undefined;
}

/** Every manager, by `id`. */
export function listManagers(db: DatabaseSync): User[] {
  return db.prepare(`SELECT ${COLUMNS} FROM users WHERE id IN (SELECT user_id FROM managers) ORDER BY id`).all().map(toUser);
}

/** Makes the user with this email, as accounts keep it, a manager. The database decides whether they are one already. */
export function appointManager(db: DatabaseSync, email: string): User | 'no account' | 'manager already' {
  const row = db.prepare(`SELECT ${COLUMNS} FROM users WHERE email = ?`).get(email);
  if (!row) return 'no account';
  const user = toUser(row);
  const { changes } = db.prepare('INSERT INTO managers (user_id) VALUES (?) ON CONFLICT (user_id) DO NOTHING').run(user.id);
  return changes ? user : 'manager already';
}

/**
 * Makes the user no manager, unless they are the only one. One statement counts and removes, so that of removals at the
 * same time one manager remains.
 */
export function removeManager(db: DatabaseSync, userId: number): 'removed' | 'no manager' | 'the only one' {
  const { changes } = db.prepare('DELETE FROM managers WHERE user_id = ? AND (SELECT count(*) FROM managers) > 1').run(userId);
  if (changes) return 'removed';
  return isManager(db, userId) ? 'the only one' : 'no manager';
}
