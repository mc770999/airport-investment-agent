import { APICallError } from 'ai';
import { cookies } from 'next/headers';
import { KEY_PATTERN } from '@/common/data/gemini-key';
import { KEY_CHECK_TIMEOUT_MS, KEY_CHECK_URL, KEY_COOKIE, KEY_COOKIE_OPTIONS } from './constants';

export async function readGeminiKey() {
  const saved = (await cookies()).get(KEY_COOKIE)?.value;
  return saved ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
}

export async function saveGeminiKey(key: string) {
  (await cookies()).set(KEY_COOKIE, key, KEY_COOKIE_OPTIONS);
}

export async function removeGeminiKey() {
  (await cookies()).set(KEY_COOKIE, '', { ...KEY_COOKIE_OPTIONS, maxAge: 0 });
}

export async function googleAcceptsKey(key: string) {
  const response = await fetch(KEY_CHECK_URL, {
    headers: { 'x-goog-api-key': key },
    cache: 'no-store',
    signal: AbortSignal.timeout(KEY_CHECK_TIMEOUT_MS),
  });
  if (response.status >= 500) throw new Error('Google could not check the key');
  return response.ok || response.status === 429;
}

export function isKeyError(error: unknown) {
  if (!APICallError.isInstance(error)) return false;
  return error.statusCode === 401 || error.statusCode === 403 || Boolean(error.responseBody?.includes('API_KEY_INVALID'));
}

export function hideKeys<T>(messages: T): T {
  return JSON.parse(JSON.stringify(messages).replace(new RegExp(KEY_PATTERN, 'g'), '[hidden key]'));
}
