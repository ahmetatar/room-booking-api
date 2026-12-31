import { STATUS_CODES } from 'node:http';
import type { ErrorRequestHandler, RequestHandler } from 'express';

/** An error whose message the caller may read. Any other error is answered with 500 and no detail. */
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const answerNotFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'not found' });
};

/** The type of what express.json() throws for a body that is not JSON. */
const isUnreadableBody = (error: unknown) => error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed';

/** The status of an error Express raises for a request it cannot read, such as a body that is too large; otherwise null. */
function statusOf(error: unknown) {
  const status = error instanceof Error && 'status' in error ? error.status : null;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : null;
}

export const answerError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return void res.status(error.status).json({ error: error.message });
  if (isUnreadableBody(error)) return void res.status(400).json({ error: 'the body is not valid JSON' });
  const status = statusOf(error);
  if (status) return void res.status(status).json({ error: (STATUS_CODES[status] ?? 'bad request').toLowerCase() });
  console.error(error);
  res.status(500).json({ error: 'internal error' });
};
