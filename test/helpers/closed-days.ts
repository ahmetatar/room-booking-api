import type { TestApp } from './app.ts';
import { assertStatus } from './expect.ts';

interface SignedIn { headers: Record<string, string> }

export interface ClosedDay { date: string; reason: string }

/** The closed days, as a client without a session gets them. */
export const closedDays = async (app: TestApp): Promise<ClosedDay[]> =>
  assertStatus(await app.send('GET', '/closed-days'), 200, 'list closed days').closedDays;

/** Closes a day; the answer is the caller's to judge. */
export const closeDay = (app: TestApp, { headers }: SignedIn, date: string, reason = 'Holiday') =>
  app.send('POST', '/closed-days', { date, reason }, headers);

/** Opens a day again; the answer is the caller's to judge. */
export const openDay = (app: TestApp, { headers }: SignedIn, date: string) => app.send('DELETE', `/closed-days/${date}`, undefined, headers);
