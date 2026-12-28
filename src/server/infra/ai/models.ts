import 'server-only';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createProviderRegistry } from 'ai';
import type { AiModelId } from '@/common/data/ai-providers';
import type { ApiKey } from '@/common/schemas/api-key-schema';

export function createModel({ apiKey }: ApiKey, modelId: AiModelId) {
  const registry = createProviderRegistry({
    google: createGoogle({ apiKey }),
    openai: createOpenAI({ apiKey }),
    anthropic: createAnthropic({ apiKey }),
  });
  return registry.languageModel(modelId);
}
