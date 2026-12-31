import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { HttpError } from '../../src/shared/errors.ts';
import { readInput } from '../../src/shared/input.ts';

const schema = z.strictObject({ size: z.string().transform(Number).pipe(z.number().min(1)) });

test('gives what the schema makes of the input', () => {
  assert.deepEqual(readInput(schema, { size: '3' }), { size: 3 });
});

test('anything else is a 400 that names the field', () => {
  assert.throws(() => readInput(schema, { size: '0' }), (error) => error instanceof HttpError && error.status === 400 && error.message.startsWith('size: '));
  assert.throws(() => readInput(schema, undefined), (error) => error instanceof HttpError && error.status === 400 && error.message !== '');
});
