import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { AI_MODEL_IDS, type AiModelId } from '@/common/data/ai-providers';
import { aiSettings } from './config';

const COOKIE_OPTIONS = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: aiSettings.modelCookie.lifetimeSeconds } as const;

export const modelIdSchema = z.enum(AI_MODEL_IDS);

export async function readModelCookie() {
  return modelIdSchema.safeParse((await cookies()).get(aiSettings.modelCookie.name)?.value).data;
}

export async function saveModelCookie(modelId: AiModelId) {
  (await cookies()).set(aiSettings.modelCookie.name, modelId, COOKIE_OPTIONS);
}

export async function removeModelCookie() {
  (await cookies()).set(aiSettings.modelCookie.name, '', { ...COOKIE_OPTIONS, maxAge: 0 });
}
