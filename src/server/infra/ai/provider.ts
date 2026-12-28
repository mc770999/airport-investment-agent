import { createGoogle } from '@ai-sdk/google';
import { APICallError } from 'ai';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const KEY_CHECK_URL = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1';
const KEY_CHECK_TIMEOUT_MS = 10_000;

export const serverApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

export const createModel = (apiKey: string) => createGoogle({ apiKey })(process.env.AI_MODEL ?? DEFAULT_MODEL);

export async function providerAcceptsKey(apiKey: string) {
  const response = await fetch(KEY_CHECK_URL, {
    headers: { 'x-goog-api-key': apiKey },
    cache: 'no-store',
    signal: AbortSignal.timeout(KEY_CHECK_TIMEOUT_MS),
  });
  if (response.status >= 500) throw new Error('The provider could not check the key');
  return response.ok || response.status === 429;
}

export function isApiKeyError(error: unknown) {
  if (!APICallError.isInstance(error)) return false;
  return error.statusCode === 401 || error.statusCode === 403 || Boolean(error.responseBody?.includes('API_KEY_INVALID'));
}
