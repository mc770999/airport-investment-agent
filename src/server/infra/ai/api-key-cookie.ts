import 'server-only';
import { cookies } from 'next/headers';
import { AI_PROVIDERS, type AiProvider } from '@/common/data/ai-providers';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import { aiSettings } from './config';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
  maxAge: aiSettings.apiKeyCookie.lifetimeSeconds,
} as const;

const cookieName = (provider: AiProvider['id']) => `${aiSettings.apiKeyCookie.namePrefix}${provider}`;

export async function readApiKeys(): Promise<ApiKey[]> {
  const saved = await cookies();
  return AI_PROVIDERS.flatMap(({ id }) => {
    const apiKey = saved.get(cookieName(id))?.value;
    return apiKey ? [{ provider: id, apiKey }] : [];
  });
}

export async function saveApiKeyCookie({ provider, apiKey }: ApiKey) {
  (await cookies()).set(cookieName(provider), apiKey, COOKIE_OPTIONS);
}

export async function removeApiKeyCookie(provider: AiProvider['id']) {
  (await cookies()).set(cookieName(provider), '', { ...COOKIE_OPTIONS, maxAge: 0 });
}
