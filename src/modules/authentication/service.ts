import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashPassword, isPassword } from './password.ts';

export interface NewUser {
  email: string;
  name: string;
  password: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
}

const SESSION_MS = 12 * 60 * 60 * 1000;

/** The name is read as bytes, because node:sqlite can cut a text short at a U+0000 in it. */
export const COLUMNS = 'id, email, CAST(name AS BLOB) AS name';

export function toUser(row: Record<string, unknown>): User {
  return { id: row.id as number, email: row.email as string, name: Buffer.from(row.name as Uint8Array).toString() };
}

/** Adds the user, or gives undefined when the email is taken. The database decides that, also for requests at the same time. */
export async function addUser(db: DatabaseSync, { email, name, password }: NewUser): Promise<User | undefined> {
  const hash = await hashPassword(password);
  const row = db
    .prepare(`INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING RETURNING ${COLUMNS}`)
    .get(email, name, hash);
  return row && toUser(row);
}

const hashToken = (token: string) => createHash('sha256').update(token).digest();

/** Starts a session of the user with this email and password, or gives undefined when they are not right. */
export async function startSession(db: DatabaseSync, now: () => Date, { email, password }: { email: string; password: string }) {
  const user = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
  if (!(await isPassword(password, user?.password_hash as string | undefined))) return undefined;
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now().getTime() + SESSION_MS).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), user!.id as number, expiresAt);
  return { token, expiresAt };
}

/** The user of the session with this token, or undefined when no session that holds has it. */
export function userOfSession(db: DatabaseSync, now: () => Date, token: string): User | undefined {
  const row = db
    .prepare(`SELECT ${COLUMNS} FROM users WHERE id = (SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?)`)
    .get(hashToken(token), now().toISOString());
  return row && toUser(row);
}

export function endSession(db: DatabaseSync, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}
