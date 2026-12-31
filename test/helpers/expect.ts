import assert from 'node:assert/strict';
import type { Answer } from './app.ts';

/** Asserts the status and that the body is `{ "error": "<text>" }`. */
export function assertError({ status, body }: Answer, expected: number, what = 'the answer') {
  assert.equal(status, expected, `${what} ${JSON.stringify(body)}`);
  assert.deepEqual(Object.keys(body ?? {}), ['error'], what);
  assert.equal(typeof body.error, 'string', what);
  assert.notEqual(body.error.trim(), '', what);
}

/** Asserts the status and returns the body. */
export function assertStatus({ status, body }: Answer, expected: number, what = '') {
  assert.equal(status, expected, `${what} ${JSON.stringify(body)}`);
  return body;
}
