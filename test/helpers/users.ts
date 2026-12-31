import type { TestApp } from './app.ts';
import { assertStatus } from './expect.ts';

export const PASSWORD = 'correct horse battery';

/** Signs a user in and returns the header that shows it. */
export async function signIn(app: TestApp, email: string) {
  const { token } = assertStatus(await app.send('POST', '/sessions', { email, password: PASSWORD }), 201, 'sign in');
  return { authorization: `Bearer ${token}` };
}

/** Creates an account and signs it in: { id, email, headers }. */
export async function newUser(app: TestApp, name: string) {
  const email = `${name.toLowerCase()}@example.com`;
  const { id } = assertStatus(await app.send('POST', '/users', { email, name, password: PASSWORD }), 201, 'create an account');
  return { id: id as number, email, headers: await signIn(app, email) };
}
