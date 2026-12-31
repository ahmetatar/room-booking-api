import type { TestApp } from './app.ts';
import { assertStatus } from './expect.ts';

export interface Booking { id: number; roomId: number; userId: number; startsAt: string; endsAt: string }

interface SignedIn { headers: Record<string, string> }

/** Asks for a booking; the answer is the caller's to judge. */
export const book = (app: TestApp, { headers }: SignedIn, roomId: number, startsAt: string, endsAt: string) =>
  app.send('POST', '/bookings', { roomId, startsAt, endsAt }, headers);

/** A user's own bookings, as GET /bookings lists them. */
export const bookingsOf = async (app: TestApp, { headers }: SignedIn): Promise<Booking[]> =>
  assertStatus(await app.send('GET', '/bookings', undefined, headers), 200, 'list bookings').bookings;
