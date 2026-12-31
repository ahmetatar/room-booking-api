import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './password.ts';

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

/** The name is read as bytes, because node:sqlite can cut a text short at a U+0000 in it. */
const COLUMNS = 'id, email, CAST(name AS BLOB) AS name';

function toUser(row: Record<string, unknown>): User {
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
