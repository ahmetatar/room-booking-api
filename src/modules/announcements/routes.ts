import { Router } from 'express';
import { z } from 'zod';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { listAnnouncements, publishAnnouncement } from './service.ts';

/** Text of 1 to `max` characters after its ends are trimmed. Half of a surrogate pair is no character, and could not be kept. */
const words = (max: number) => z.string().trim().min(1).max(max).refine((value) => value.isWellFormed(), 'not valid Unicode');

const newAnnouncement = z.strictObject({ title: words(100), text: words(2000) });

export default function announcementRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.post('/announcements', (req, res) => {
    res.status(201).json(publishAnnouncement(db, readInput(newAnnouncement, req.body), now()));
  });
  router.get('/announcements', (_req, res) => {
    res.json({ announcements: listAnnouncements(db) });
  });
  return router;
}
