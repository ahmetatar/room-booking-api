import { z } from 'zod';
import { HttpError } from './errors.ts';

/** What a request sent, as the schema has it; anything else is answered with 400 and the first thing that is wrong. */
export function readInput<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const { success, data, error } = schema.safeParse(value);
  if (success) return data;
  const [issue] = error.issues;
  throw new HttpError(400, [issue?.path.join('.'), issue?.message].filter(Boolean).join(': ') || 'wrong input');
}
