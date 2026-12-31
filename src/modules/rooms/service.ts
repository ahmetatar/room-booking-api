import type { DatabaseSync } from 'node:sqlite';

export const EQUIPMENT = ['phone', 'screen', 'video', 'whiteboard'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export interface NewRoom {
  name: string;
  capacity: number;
  equipment: Equipment[];
}

export interface Room extends NewRoom {
  id: number;
}

/** The name is read as bytes, because node:sqlite can cut a text short at a U+0000 in it. */
const COLUMNS = 'id, CAST(name AS BLOB) AS name, capacity, equipment';

function toRoom(row: Record<string, unknown>): Room {
  return {
    id: row.id as number,
    name: Buffer.from(row.name as Uint8Array).toString(),
    capacity: row.capacity as number,
    equipment: JSON.parse(row.equipment as string) as Equipment[],
  };
}

/** What names are compared by: two names are the same when their keys are equal. It is not the order of the list. */
function nameKey(name: string): string {
  // I, İ, ı and i become one letter. toLowerCase() makes İ an i with U+0307, which goes with the dotless ı.
  return name.toLowerCase().normalize('NFD').replace(/\u0131|i\u0307/g, 'i');
}

/** Adds the room, or gives undefined when its name is taken. The database decides that, also for requests at the same time. */
export function addRoom(db: DatabaseSync, { name, capacity, equipment }: NewRoom): Room | undefined {
  const row = db
    .prepare(`INSERT INTO rooms (name, name_key, capacity, equipment) VALUES (?, ?, ?, ?) ON CONFLICT (name_key) DO NOTHING RETURNING ${COLUMNS}`)
    .get(name, nameKey(name), capacity, JSON.stringify([...new Set(equipment)].sort()));
  return row && toRoom(row);
}

export function findRoom(db: DatabaseSync, id: number): Room | undefined {
  const row = db.prepare(`SELECT ${COLUMNS} FROM rooms WHERE id = ?`).get(id);
  return row && toRoom(row);
}

export interface RoomFilter {
  /** At least 1; may be Infinity. */
  minCapacity?: number;
  /** A room has to have every one of these. */
  equipment?: Equipment[];
}

export const SORTS = ['name', '-name', 'capacity', '-capacity'] as const;
export type Sort = (typeof SORTS)[number];

/**
 * The rooms that pass the filter, in the order asked for. "By name" is by name in lower case. Sorted here: SQLite orders by UTF-8 bytes, which is not the order of JavaScript's
 * `<` for characters above U+FFFF. No two rooms compare as equal: names that are
 * equal in lower case have the same key, which is unique.
 */
export function listRooms(db: DatabaseSync, { minCapacity = 1, equipment = [] }: RoomFilter = {}, sort: Sort = 'name'): Room[] {
  const byName = db
    .prepare(
      `SELECT ${COLUMNS} FROM rooms WHERE capacity >= ?
       AND NOT EXISTS (SELECT 1 FROM json_each(?) AS wanted WHERE wanted.value NOT IN (SELECT value FROM json_each(rooms.equipment)))`,
    )
    .all(minCapacity, JSON.stringify(equipment))
    .map(toRoom)
    .map((room) => ({ room, key: room.name.toLowerCase() }))
    .sort((a, b) => (a.key < b.key ? -1 : 1))
    .map(({ room }) => room);
  if (sort === 'name') return byName;
  if (sort === '-name') return byName.reverse();
  const direction = sort === 'capacity' ? 1 : -1;
  // The sort is stable, so rooms of the same capacity stay by name, from the lowest to the highest.
  return byName.sort((a, b) => direction * (a.capacity - b.capacity));
}
