import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createProviderRegistry } from 'ai';
import { AI_PROVIDERS } from '@/common/data/ai-providers';
import type { ApiKey } from '@/common/schemas/api-key-schema';

export function createModel({ provider, apiKey }: ApiKey) {
  const registry = createProviderRegistry({
    google: createGoogle({ apiKey }),
    openai: createOpenAI({ apiKey }),
    anthropic: createAnthropic({ apiKey }),
  });
  const { model } = AI_PROVIDERS.find(({ id }) => id === provider) ?? AI_PROVIDERS[0];
  return registry.languageModel(model);
}
