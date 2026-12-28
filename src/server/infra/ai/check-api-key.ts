import { generateText } from 'ai';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import { createModel } from './models';

const CHECK_TIMEOUT_MS = 15_000;
const CHECK_OUTPUT_TOKENS = 16;

export const checkApiKey = (apiKey: ApiKey) =>
  generateText({
    model: createModel(apiKey),
    prompt: 'Reply with OK.',
    maxOutputTokens: CHECK_OUTPUT_TOKENS,
    maxRetries: 0,
    providerOptions: { openai: { store: false } },
    abortSignal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
  });
