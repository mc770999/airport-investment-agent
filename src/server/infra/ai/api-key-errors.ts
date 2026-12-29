import { APICallError, RetryError } from 'ai';
import { openRouterErrorSchema } from './schemas';

const callError = (error: unknown) => {
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  return APICallError.isInstance(cause) ? cause : undefined;
};

export function isKeyRefused(error: unknown) {
  const cause = callError(error);
  return cause?.statusCode === 401 || cause?.statusCode === 403 || Boolean(cause?.responseBody?.includes('API_KEY_INVALID'));
}

function errorMetadata(body = '') {
  try {
    return openRouterErrorSchema.safeParse(JSON.parse(body)).data?.error.metadata;
  } catch {
    return undefined;
  }
}

/** The company that runs the model is overloaded. With the user's own provider key (BYOK), its limit is the user's. */
export function isModelBusy(error: unknown) {
  const cause = callError(error);
  if (cause?.statusCode !== 429 && cause?.statusCode !== 503) return false;
  const metadata = errorMetadata(cause.responseBody);
  if (!metadata || metadata.is_byok) return false;
  return metadata.error_type === 'provider_overloaded' || metadata.limit_source === 'upstream_provider_shared_pool' || metadata.provider_code != null;
}

export function isLimitReached(error: unknown) {
  if (isModelBusy(error)) return false;
  const cause = callError(error);
  return cause?.statusCode === 429 || cause?.statusCode === 402 || Boolean(cause?.responseBody?.includes('credit balance is too low'));
}
