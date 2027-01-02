import type { TestApp } from './app.ts';
import { assertStatus } from './expect.ts';

interface SignedIn { headers: Record<string, string> }

export interface Manager { id: number; email: string; name: string }

/** The managers, as a manager gets them from GET /managers. */
export const managersFor = async (app: TestApp, { headers }: SignedIn): Promise<Manager[]> =>
  assertStatus(await app.send('GET', '/managers', undefined, headers), 200, 'list managers').managers;

/** Appoints the user with this email; the answer is the caller's to judge. */
export const appoint = (app: TestApp, { headers }: SignedIn, email: string) => app.send('POST', '/managers', { email }, headers);

/** Removes a manager by the id of the user; the answer is the caller's to judge. */
export const removeManager = (app: TestApp, { headers }: SignedIn, id: unknown) => app.send('DELETE', `/managers/${id}`, undefined, headers);
