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

export const answerError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return void res.status(error.status).json({ error: error.message });
  if (isUnreadableBody(error)) return void res.status(400).json({ error: 'the body is not valid JSON' });
  console.error(error);
  res.status(500).json({ error: 'internal error' });
};
