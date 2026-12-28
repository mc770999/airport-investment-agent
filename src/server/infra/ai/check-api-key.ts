import 'server-only';
import { generateText } from 'ai';
import { defaultModel, providerOfKey } from '@/common/data/ai-providers';
import { ApiKeyLimitError, ApiKeyNotCheckedError, ApiKeyNotValidError } from '@/common/errors/errors';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import { aiSettings } from './config';
import { isKeyRefused, isLimitReached } from './api-key-errors';
import { createModel } from './models';

export async function checkApiKey(apiKey: ApiKey) {
  if (providerOfKey(apiKey.apiKey)?.id !== apiKey.provider) throw new ApiKeyNotValidError();

  try {
    await generateText({
      model: createModel(apiKey, defaultModel(apiKey.provider)),
      prompt: 'Reply with OK.',
      maxOutputTokens: aiSettings.keyCheck.maxOutputTokens,
      maxRetries: aiSettings.keyCheck.maxRetries,
      providerOptions: { openai: { store: false } },
      abortSignal: AbortSignal.timeout(aiSettings.keyCheck.timeoutMs),
    });
  } catch (cause) {
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new ApiKeyNotCheckedError({ cause });
  }
}
