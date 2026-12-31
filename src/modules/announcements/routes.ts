import { Router } from 'express';
import { z } from 'zod';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { listAnnouncements, publishAnnouncement } from './service.ts';

/** Text of 1 to `max` characters after its ends are trimmed. Half of a surrogate pair is no character, and could not be kept. */
const words = (max: number) => z.string().trim().min(1).max(max).refine((value) => value.isWellFormed(), 'not valid Unicode');

/**
 * A date and time with seconds and an offset, as that moment in UTC to the millisecond; it has to be later than `after`.
 * A year past 9999 is written with a sign, which is not the form of the answer and would not compare as a time.
 */
const endAfter = (after: Date) =>
  z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .refine((end) => end > after, 'must be later than now')
    .refine((end) => end.getUTCFullYear() <= 9999, 'must be before the year 10000')
    .transform((end) => end.toISOString());

const newAnnouncement = (publishedAt: Date) =>
  z.strictObject({ title: words(100), text: words(2000), expiresAt: endAfter(publishedAt).nullable().default(null) });

export default function announcementRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.post('/announcements', (req, res) => {
    const publishedAt = now();
    res.status(201).json(publishAnnouncement(db, readInput(newAnnouncement(publishedAt), req.body), publishedAt));
  });
  router.get('/announcements', (_req, res) => {
    res.json({ announcements: listAnnouncements(db, now()) });
  });
  return router;
}
