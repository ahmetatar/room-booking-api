import { z } from 'zod';

/** Every environment variable the app reads, checked once at the start. */
const schema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  DATABASE_PATH: z.string().min(1).default('var/room-booking.db'),
});

export function readConfig(env: NodeJS.ProcessEnv) {
  const { PORT, DATABASE_PATH } = schema.parse(env);
  return { port: PORT, databasePath: DATABASE_PATH };
}
