import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.ts';
import { readInput } from '../../shared/input.ts';
import { signedIn } from '../authentication/signed-in.ts';
import type { ModuleContext } from '../load.ts';
import { findRoom } from '../rooms/service.ts';
import { readSettings } from '../settings/service.ts';
import { isWithinOpeningHours } from './hours.ts';
import { addBooking, cancelBooking, listBookings } from './service.ts';

/**
 * A date and time with seconds and an offset, of a whole minute, as a Date. The parts of a second are looked at in the text,
 * because a Date drops what is finer than a millisecond.
 * A refusal aborts, so that the checks of the whole booking see only Dates. A year past 9999 is written with a sign, which would not compare as a time.
 */
const minute = () =>
  z.iso
    .datetime({ offset: true, abort: true })
    .refine((value) => /T\d\d:\d\d:00(\.0+)?(Z|[+-])/.test(value), { message: 'must be a whole minute', abort: true })
    .transform((value) => new Date(value))
    .refine((value) => value.getUTCFullYear() <= 9999, { message: 'must be before the year 10000', abort: true });

const DIGITS = /^[0-9]+$/;

/** `at` is the time now: a booking may start in the minute that is running, not before it. */
const newBooking = (at: Date) =>
  z
    .strictObject({ roomId: z.number().int(), startsAt: minute(), endsAt: minute() })
    .refine(({ startsAt, endsAt }) => endsAt > startsAt, { path: ['endsAt'], message: 'must be later than startsAt' })
    .refine(({ startsAt }) => startsAt.getTime() >= Math.floor(at.getTime() / 60_000) * 60_000, { path: ['startsAt'], message: 'must not be in the past' });

export default function bookingRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.post('/bookings', (req, res) => {
    const { user } = signedIn({ db, now }, req);
    const { roomId, startsAt, endsAt } = readInput(newBooking(now()), req.body);
    if (!findRoom(db, roomId)) throw new HttpError(404, 'no such room');
    if (!isWithinOpeningHours(readSettings(db), startsAt, endsAt)) throw new HttpError(400, 'not within the opening hours of one day');
    const booking = addBooking(db, user.id, { roomId, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
    if (!booking) throw new HttpError(409, 'the time is taken');
    res.status(201).json(booking);
  });
  router.get('/bookings', (req, res) => {
    const { user } = signedIn({ db, now }, req);
    res.json({ bookings: listBookings(db, user.id) });
  });
  router.delete('/bookings/:id', (req, res) => {
    const { user } = signedIn({ db, now }, req);
    const { id } = req.params;
    const outcome = DIGITS.test(id) ? cancelBooking(db, user.id, Number(id), now()) : 'unknown';
    if (outcome === 'unknown') throw new HttpError(404, 'no such booking');
    if (outcome === 'started') throw new HttpError(409, 'the booking has started');
    res.status(204).end();
  });
  return router;
}
