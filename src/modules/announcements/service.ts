import type { DatabaseSync } from 'node:sqlite';

export interface NewAnnouncement {
  title: string;
  text: string;
  expiresAt: string | null;
}

export interface Announcement extends NewAnnouncement {
  id: number;
  publishedAt: string;
}

/** The title and the text are read as bytes, because node:sqlite can cut a text short at a U+0000 in it. */
const COLUMNS = 'id, CAST(title AS BLOB) AS title, CAST(text AS BLOB) AS text, published_at, expires_at';

function toAnnouncement(row: Record<string, unknown>): Announcement {
  return {
    id: row.id as number,
    title: Buffer.from(row.title as Uint8Array).toString(),
    text: Buffer.from(row.text as Uint8Array).toString(),
    publishedAt: row.published_at as string,
    expiresAt: row.expires_at as string | null,
  };
}

export function publishAnnouncement(db: DatabaseSync, { title, text, expiresAt }: NewAnnouncement, publishedAt: Date): Announcement {
  const row = db
    .prepare(`INSERT INTO announcements (title, text, published_at, expires_at) VALUES (?, ?, ?, ?) RETURNING ${COLUMNS}`)
    .get(title, text, publishedAt.toISOString(), expiresAt);
  return toAnnouncement(row!);
}

/** Those that have not expired at `at`, the newest first; of two published at the same moment, the one with the higher id. */
export function listAnnouncements(db: DatabaseSync, at: Date): Announcement[] {
  return db
    .prepare(`SELECT ${COLUMNS} FROM announcements WHERE expires_at IS NULL OR expires_at > ? ORDER BY published_at DESC, id DESC`)
    .all(at.toISOString())
    .map(toAnnouncement);
}
