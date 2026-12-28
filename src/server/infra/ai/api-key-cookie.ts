import { cookies } from 'next/headers';

const API_KEY_COOKIE = 'api-key';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
  maxAge: 60 * 60 * 24 * 30,
} as const;

export async function readApiKeyCookie() {
  return (await cookies()).get(API_KEY_COOKIE)?.value;
}

export async function saveApiKeyCookie(apiKey: string) {
  (await cookies()).set(API_KEY_COOKIE, apiKey, COOKIE_OPTIONS);
}

export async function removeApiKeyCookie() {
  (await cookies()).set(API_KEY_COOKIE, '', { ...COOKIE_OPTIONS, maxAge: 0 });
}
