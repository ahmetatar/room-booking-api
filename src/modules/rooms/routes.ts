import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.ts';
import { readInput } from '../../shared/input.ts';
import type { ModuleContext } from '../load.ts';
import { EQUIPMENT, addRoom, findRoom, listRooms } from './service.ts';

const newRoom = z.strictObject({
  // Half of a surrogate pair is no character, and the database could not keep it as it was sent.
  name: z.string().trim().min(1).max(60).refine((name) => name.isWellFormed(), 'not valid Unicode'),
  capacity: z.number().int().min(1).max(500),
  equipment: z.array(z.enum(EQUIPMENT)).default([]),
});

const DIGITS = /^[0-9]+$/;

// A parameter that is there twice comes as an array, which z.string() refuses. Others than these are ignored.
const roomFilter = z.object({
  // Not z.coerce, which refuses a number so long that it becomes Infinity; no room has that many, so the list is empty.
  minCapacity: z.string().regex(DIGITS, 'must be a whole number, as digits only').transform(Number)
    .refine((capacity) => capacity >= 1, 'must be 1 or more').optional(),
  equipment: z.string().transform((list) => list.split(',')).pipe(z.array(z.enum(EQUIPMENT))).optional(),
});

export default function roomRoutes({ db }: ModuleContext) {
  const router = Router();
  router.post('/rooms', (req, res) => {
    const room = addRoom(db, readInput(newRoom, req.body));
    if (!room) throw new HttpError(409, 'a room with this name exists');
    res.status(201).json(room);
  });
  router.get('/rooms', (req, res) => {
    res.json({ rooms: listRooms(db, readInput(roomFilter, req.query)) });
  });
  router.get('/rooms/:id', (req, res) => {
    const { id } = req.params;
    const room = DIGITS.test(id) ? findRoom(db, Number(id)) : undefined;
    if (!room) throw new HttpError(404, 'no such room');
    res.json(room);
  });
  return router;
}
