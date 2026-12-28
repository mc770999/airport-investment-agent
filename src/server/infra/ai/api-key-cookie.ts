import { cookies } from 'next/headers';
import { type ApiKey, apiKeySchema } from '@/common/schemas/api-key-schema';

const API_KEY_COOKIE = 'api-key';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
  maxAge: 60 * 60 * 24 * 30,
} as const;

export async function readApiKeyCookie(): Promise<ApiKey | undefined> {
  const saved = (await cookies()).get(API_KEY_COOKIE)?.value;
  try {
    return saved ? apiKeySchema.parse(JSON.parse(saved)) : undefined;
  } catch {
    return undefined;
  }
}

export async function saveApiKeyCookie(apiKey: ApiKey) {
  (await cookies()).set(API_KEY_COOKIE, JSON.stringify(apiKey), COOKIE_OPTIONS);
}

export async function removeApiKeyCookie() {
  (await cookies()).set(API_KEY_COOKIE, '', { ...COOKIE_OPTIONS, maxAge: 0 });
}
