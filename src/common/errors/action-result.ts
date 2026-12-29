import { z } from 'zod';
import { ERROR_CODES, type ErrorCode } from './codes';
import { AppError } from './errors';

const actionFailure = z.object({ ok: z.literal(false), code: z.enum(Object.keys(ERROR_CODES) as [ErrorCode, ...ErrorCode[]]), canRetry: z.boolean() });

export type ActionFailure = z.infer<typeof actionFailure>;
export type ActionResult<T> = { ok: true; data: T } | ActionFailure;

const failureWith = (code: ErrorCode): ActionFailure => ({ ok: false, code, canRetry: (ERROR_CODES[code] === 'internal' && code !== 'FILES_NOT_CONNECTED') || code === 'API_KEY_LIMIT' });

export const UNEXPECTED_FAILURE = failureWith('UNEXPECTED');

export const failureOf = (error: unknown) => (error instanceof AppError ? failureWith(error.code) : UNEXPECTED_FAILURE);

export function readFailure(text: string): ActionFailure {
  try {
    return actionFailure.parse(JSON.parse(text));
  } catch {
    return UNEXPECTED_FAILURE;
  }
}
