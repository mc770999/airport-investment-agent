import 'server-only';
import { APICallError, generateText } from 'ai';
import { defaultModel, providerOfKey } from '@/common/data/ai-providers';
import { ApiKeyLimitError, ApiKeyNotCheckedError, ApiKeyNotValidError } from '@/common/errors/errors';
import type { ApiKey } from '@/common/types/api-key';
import { aiSettings } from './config';
import { isKeyRefused, isLimitReached, isModelBusy } from './api-key-errors';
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

/** Asks about the key itself, so the check needs no model and uses no free request. */
async function readKey(url: string, headers: Record<string, string>) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(aiSettings.keyCheck.timeoutMs) });
  if (!response.ok) throw new APICallError({ message: 'The key check failed.', url, requestBodyValues: {}, statusCode: response.status, responseBody: await response.text() });
}

/** Shows also that the key has credit. A busy model answers only after it accepted the key. */
const tryModel = (apiKey: ApiKey) =>
  askDefaultModel(apiKey).catch((cause) => {
    if (!isModelBusy(cause)) throw cause;
  });

const KEY_CHECKS: Record<ApiKey['provider'], (apiKey: ApiKey) => Promise<unknown>> = {
  google: ({ apiKey }) => readKey(`${aiSettings.google.apiUrl}/models?pageSize=1`, { 'x-goog-api-key': apiKey }),
  openrouter: ({ apiKey }) => readKey(`${aiSettings.openRouter.apiUrl}/key`, { Authorization: `Bearer ${apiKey}` }),
  openai: tryModel,
  anthropic: tryModel,
};

export async function checkApiKey(apiKey: ApiKey) {
  if (providerOfKey(apiKey.apiKey)?.id !== apiKey.provider) throw new ApiKeyNotValidError();

  try {
    await KEY_CHECKS[apiKey.provider](apiKey);
  } catch (cause) {
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new ApiKeyNotCheckedError({ cause });
  }
}
