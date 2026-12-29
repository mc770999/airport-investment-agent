import 'server-only';
import { APICallError, generateText } from 'ai';
import { defaultModel, providerOfKey } from '@/common/data/ai-providers';
import { ApiKeyLimitError, ApiKeyNotCheckedError, ApiKeyNotValidError } from '@/common/errors/errors';
import type { ApiKey } from '@/common/types/api-key';
import { aiSettings } from './config';
import { isKeyRefused, isLimitReached } from './api-key-errors';
import { createModel } from './models';

const askDefaultModel = (apiKey: ApiKey) =>
  generateText({
    model: createModel(apiKey, defaultModel(apiKey.provider)),
    prompt: 'Reply with OK.',
    maxOutputTokens: aiSettings.keyCheck.maxOutputTokens,
    maxRetries: aiSettings.keyCheck.maxRetries,
    providerOptions: { openai: { store: false } },
    abortSignal: AbortSignal.timeout(aiSettings.keyCheck.timeoutMs),
  });

/** Asks about the key itself, so the check does not use one of the few free requests of the day. */
async function readOpenRouterKey({ apiKey }: ApiKey) {
  const url = `${aiSettings.openRouter.apiUrl}/key`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(aiSettings.keyCheck.timeoutMs) });
  if (!response.ok) throw new APICallError({ message: 'The key check failed.', url, requestBodyValues: {}, statusCode: response.status });
}

export async function checkApiKey(apiKey: ApiKey) {
  if (providerOfKey(apiKey.apiKey)?.id !== apiKey.provider) throw new ApiKeyNotValidError();

  try {
    await (apiKey.provider === 'openrouter' ? readOpenRouterKey(apiKey) : askDefaultModel(apiKey));
  } catch (cause) {
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new ApiKeyNotCheckedError({ cause });
  }
}
