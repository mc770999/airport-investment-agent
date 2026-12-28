import 'server-only';
import { generateText } from 'ai';
import { defaultModel, providerOfKey } from '@/common/data/ai-providers';
import { ApiKeyLimitError, ApiKeyNotCheckedError, ApiKeyNotValidError } from '@/common/errors/errors';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import { isKeyRefused, isLimitReached } from './api-key-errors';
import { createModel } from './models';

const CHECK_TIMEOUT_MS = 15_000;
const CHECK_OUTPUT_TOKENS = 16;

export async function checkApiKey(apiKey: ApiKey) {
  if (providerOfKey(apiKey.apiKey)?.id !== apiKey.provider) throw new ApiKeyNotValidError();

  try {
    await generateText({
      model: createModel(apiKey, defaultModel(apiKey.provider)),
      prompt: 'Reply with OK.',
      maxOutputTokens: CHECK_OUTPUT_TOKENS,
      maxRetries: 0,
      providerOptions: { openai: { store: false } },
      abortSignal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
  } catch (cause) {
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new ApiKeyNotCheckedError({ cause });
  }
}
