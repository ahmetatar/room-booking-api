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
