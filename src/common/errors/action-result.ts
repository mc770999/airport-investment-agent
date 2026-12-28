import { z } from 'zod';
import { ERROR_CODES, type ErrorCode } from './codes';
import { AppError } from './errors';

export const actionFailure = z.object({ ok: z.literal(false), code: z.enum(Object.keys(ERROR_CODES) as [ErrorCode, ...ErrorCode[]]) });

export type ActionFailure = z.infer<typeof actionFailure>;
export type ActionResult<T> = { ok: true; data: T } | ActionFailure;

export const failureOf = (error: unknown): ActionFailure => ({ ok: false, code: error instanceof AppError ? error.code : 'UNEXPECTED' });

export function readFailure(text: string): ActionFailure {
  try {
    return actionFailure.parse(JSON.parse(text));
  } catch {
    return { ok: false, code: 'UNEXPECTED' };
  }
}
