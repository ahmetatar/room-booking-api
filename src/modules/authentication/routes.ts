import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.ts';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { addUser, endSession, startSession } from './service.ts';
import { signedIn } from './signed-in.ts';

/** Half of a surrogate pair is no character: it could not be stored or hashed as it was sent. */
const text = () => z.string().refine((value) => value.isWellFormed(), 'not valid Unicode');

const newUser = z.strictObject({
  // An address as HTML's email field has it, with a dot in its domain.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .regex(z.regexes.html5Email, 'not an email address')
    .refine((email) => email.slice(email.indexOf('@')).includes('.'), 'not an email address'),
  name: text().trim().min(1).max(60),
  password: text().min(10).max(128),
});

/** Any two texts: what could not be an account's is answered like what is not. The email is compared as it is kept. */
const credentials = z.strictObject({ email: z.string().trim().toLowerCase(), password: z.string() });

export default function authenticationRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.post('/users', async (req, res) => {
    const user = await addUser(db, readInput(newUser, req.body));
    if (!user) throw new HttpError(409, 'this email has an account');
    res.status(201).json(user);
  });
  router.post('/sessions', async (req, res) => {
    const session = await startSession(db, now, readInput(credentials, req.body));
    if (!session) throw new HttpError(401, 'wrong email or password');
    res.status(201).json(session);
  });
  router.get('/me', (req, res) => {
    res.json(signedIn({ db, now }, req).user);
  });
  router.delete('/sessions/current', (req, res) => {
    endSession(db, signedIn({ db, now }, req).token);
    res.status(204).end();
  });
  return router;
}
