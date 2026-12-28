import { APICallError, RetryError } from 'ai';

const callError = (error: unknown) => {
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  return APICallError.isInstance(cause) ? cause : undefined;
};

export function isKeyRefused(error: unknown) {
  const cause = callError(error);
  return cause?.statusCode === 401 || cause?.statusCode === 403 || Boolean(cause?.responseBody?.includes('API_KEY_INVALID'));
}

export function isLimitReached(error: unknown) {
  const cause = callError(error);
  return cause?.statusCode === 429 || cause?.statusCode === 402 || Boolean(cause?.responseBody?.includes('credit balance is too low'));
}
