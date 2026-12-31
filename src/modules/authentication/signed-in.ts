import type { Request } from 'express';
import { HttpError } from '../../shared/errors.ts';
import type { ModuleContext } from '../load.ts';
import { userOfSession } from './service.ts';

/**
 * The one place that decides who is signed in; other modules ask it. Gives the user and the token of the request's session,
 * and answers 401 when it has none that holds.
 */
export function signedIn({ db, now }: ModuleContext, req: Request) {
  const token = /^Bearer +(\S+)$/i.exec(req.get('authorization') ?? '')?.[1];
  const user = token === undefined ? undefined : userOfSession(db, now, token);
  if (token === undefined || !user) throw new HttpError(401, 'not signed in');
  return { user, token };
}
