import type { Request } from 'express';
import { HttpError } from '../../shared/errors.ts';
import { signedIn } from '../authentication/signed-in.ts';
import type { ModuleContext } from '../load.ts';
import { isManager } from './service.ts';

/**
 * The one place that decides whether a request comes from a manager; other modules ask it. Gives the user, answers 401 when
 * the request has no session that holds and 403 when its user is no manager. It reads the database on every call.
 */
export function signedInManager(context: ModuleContext, req: Request) {
  const { user } = signedIn(context, req);
  if (!isManager(context.db, user.id)) throw new HttpError(403, 'only an office manager may do this');
  return user;
}
