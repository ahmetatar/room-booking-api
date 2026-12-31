import { Router } from 'express';
import { z } from 'zod';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { changeSettings, readSettings } from './service.ts';

/** `UTC` and the names the runtime lists, in the runtime's spelling. */
const timeZones = new Set(['UTC', ...Intl.supportedValuesOf('timeZone')]);

const change = z.strictObject({
  opensAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must be HH:MM from 00:00 to 23:59').optional(),
  closesAt: z.string().regex(/^(?!00:00)(([01]\d|2[0-3]):[0-5]\d|24:00)$/, 'must be HH:MM from 00:01 to 24:00').optional(),
  timeZone: z.string().refine((name) => timeZones.has(name), 'must be UTC or a time zone name such as Europe/Istanbul').optional(),
});

export default function settingsRoutes({ db }: ModuleContext) {
  const router = Router();
  router.get('/settings', (_req, res) => {
    res.json(readSettings(db));
  });
  router.patch('/settings', (req, res) => {
    res.json(changeSettings(db, readInput(change, req.body)));
  });
  return router;
}
