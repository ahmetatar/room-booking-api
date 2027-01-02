import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.ts';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { appointManager, listManagers } from './service.ts';
import { signedInManager } from './signed-in-manager.ts';

/** Any text: what could not be an account's is answered like what is not. The email is compared as accounts keep it. */
const appointment = z.strictObject({ email: z.string().trim().toLowerCase() });

export default function managerRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.get('/managers', (req, res) => {
    signedInManager({ db, now }, req);
    res.json({ managers: listManagers(db) });
  });
  router.post('/managers', (req, res) => {
    signedInManager({ db, now }, req);
    const outcome = appointManager(db, readInput(appointment, req.body).email);
    if (outcome === 'no account') throw new HttpError(404, 'no account with this email');
    if (outcome === 'manager already') throw new HttpError(409, 'this user is a manager already');
    res.status(201).json(outcome);
  });
  return router;
}
