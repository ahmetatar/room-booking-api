import type { DatabaseSync } from 'node:sqlite';

export interface NewBooking {
  roomId: number;
  /** Both as toISOString() writes them. */
  startsAt: string;
  endsAt: string;
}

export interface Booking extends NewBooking {
  id: number;
  userId: number;
}

const COLUMNS = 'id, room_id, user_id, starts_at, ends_at';

function toBooking(row: Record<string, unknown>): Booking {
  return {
    id: row.id as number,
    roomId: row.room_id as number,
    userId: row.user_id as number,
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
  };
}

/**
 * Books the room, which has to exist, for the user, or gives undefined when the time is taken: a booking of the room has a
 * moment in common with it. One statement looks and writes, so the database decides that, also for requests at the same time.
 */
export function addBooking(db: DatabaseSync, userId: number, { roomId, startsAt, endsAt }: NewBooking): Booking | undefined {
  const row = db
    .prepare(
      `INSERT INTO bookings (room_id, user_id, starts_at, ends_at)
       SELECT ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE room_id = ? AND starts_at < ? AND ends_at > ?)
       RETURNING ${COLUMNS}`,
    )
    .get(roomId, userId, startsAt, endsAt, roomId, endsAt, startsAt);
  return row && toBooking(row);
}

/** The user's bookings, past ones too, by start and then by id. */
export function listBookings(db: DatabaseSync, userId: number): Booking[] {
  return db.prepare(`SELECT ${COLUMNS} FROM bookings WHERE user_id = ? ORDER BY starts_at, id`).all(userId).map(toBooking);
}

export type Cancellation = 'cancelled' | 'started' | 'unknown';

/**
 * Cancels a booking of the user that starts after `now`, by deleting it: its time is free, and AUTOINCREMENT keeps its id
 * from being given again. 'unknown' stands for every id that is no booking of the user, whether or not someone else has it.
 */
export function cancelBooking(db: DatabaseSync, userId: number, id: number, now: Date): Cancellation {
  const deleted = db.prepare('DELETE FROM bookings WHERE id = ? AND user_id = ? AND starts_at > ?').run(id, userId, now.toISOString());
  if (deleted.changes) return 'cancelled';
  return db.prepare('SELECT 1 FROM bookings WHERE id = ? AND user_id = ?').get(id, userId) ? 'started' : 'unknown';
}
