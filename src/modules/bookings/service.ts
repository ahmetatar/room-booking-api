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

/** Books the room, which has to exist, for the user. */
export function addBooking(db: DatabaseSync, userId: number, { roomId, startsAt, endsAt }: NewBooking): Booking {
  const row = db
    .prepare(`INSERT INTO bookings (room_id, user_id, starts_at, ends_at) VALUES (?, ?, ?, ?) RETURNING ${COLUMNS}`)
    .get(roomId, userId, startsAt, endsAt);
  return toBooking(row!);
}

/** The user's bookings, past ones too, by start and then by id. */
export function listBookings(db: DatabaseSync, userId: number): Booking[] {
  return db.prepare(`SELECT ${COLUMNS} FROM bookings WHERE user_id = ? ORDER BY starts_at, id`).all(userId).map(toBooking);
}
