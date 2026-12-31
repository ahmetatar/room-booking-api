import type { TestApp } from './app.ts';
import { assertStatus } from './expect.ts';

export interface Room { id: number; name: string; capacity: number; equipment: string[] }

export const EQUIPMENT = ['phone', 'screen', 'video', 'whiteboard'];

export const addRoom = async (app: TestApp, name: string, capacity = 8, equipment: string[] = []): Promise<Room> =>
  assertStatus(await app.send('POST', '/rooms', { name, capacity, equipment }), 201, `add ${name}`);

/** The names of the rooms that GET /rooms gives for a query, in its order. */
export async function roomNames(app: TestApp, query = ''): Promise<string[]> {
  const { rooms } = assertStatus(await app.send('GET', `/rooms${query}`), 200, query);
  return rooms.map((room: Room) => room.name);
}
