import type { ActionResult } from '@/common/errors/action-result';
import { ERROR_CODES, type ErrorGroup } from '@/common/errors/codes';

const STATUS_BY_GROUP: Record<ErrorGroup, number> = { unauthorized: 401, notFound: 404, validation: 400, internal: 500 };

export async function jsonBody(request: Request) {
  const isJson = request.headers.get('content-type')?.includes('application/json');
  return isJson ? request.json().catch(() => null) : null;
}

export const actionResponse = (result: ActionResult<unknown>) =>
  Response.json(result, { status: result.ok ? 200 : STATUS_BY_GROUP[ERROR_CODES[result.code]] });

const requestOfSignal = new WeakMap<AbortSignal, Request>();

export function lastingSignal(request: Request) {
  requestOfSignal.set(request.signal, request);
  return request.signal;
}
