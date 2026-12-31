import type { DatabaseSync } from 'node:sqlite';

export interface NewAnnouncement {
  title: string;
  text: string;
}

export interface Announcement extends NewAnnouncement {
  id: number;
  publishedAt: string;
  expiresAt: string | null;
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

export function publishAnnouncement(db: DatabaseSync, { title, text }: NewAnnouncement, publishedAt: Date): Announcement {
  const row = db
    .prepare(`INSERT INTO announcements (title, text, published_at) VALUES (?, ?, ?) RETURNING ${COLUMNS}`)
    .get(title, text, publishedAt.toISOString());
  return toAnnouncement(row!);
}

/** The newest first; of two published at the same moment, the one with the higher id. */
export function listAnnouncements(db: DatabaseSync): Announcement[] {
  return db.prepare(`SELECT ${COLUMNS} FROM announcements ORDER BY published_at DESC, id DESC`).all().map(toAnnouncement);
}
