import 'server-only';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createProviderRegistry } from 'ai';
import { AI_PROVIDERS, type AiModelId, type TranscriptionModelId } from '@/common/data/ai-providers';
import type { ApiKey } from '@/common/types/api-key';
import { aiSettings } from './config';

const freeOpenRouterModels = AI_PROVIDERS.flatMap(({ id, models }) => (id === 'openrouter' ? models : []))
  .filter(({ cost }) => cost === 'free')
  .map(({ id }) => id.slice('openrouter:'.length));

/** OpenRouter itself tries the next model of the list when one is down or busy. Only free ones follow, so a fallback never costs money. */
function withFallbackModels(body: Record<string, unknown>) {
  const models = [body.model, ...freeOpenRouterModels.filter((id) => id !== body.model)];
  return { ...body, models: models.slice(0, aiSettings.openRouter.maxModelsPerRequest) };
}

const registryOf = ({ apiKey }: ApiKey) =>
  createProviderRegistry({
    google: createGoogle({ apiKey }),
    openai: createOpenAI({ apiKey }),
    anthropic: createAnthropic({ apiKey }),
    openrouter: createOpenAICompatible({ name: 'openrouter', baseURL: aiSettings.openRouter.apiUrl, apiKey, transformRequestBody: withFallbackModels }),
  });

export const createModel = (key: ApiKey, modelId: AiModelId) => registryOf(key).languageModel(modelId);
export const createTranscriptionModel = (key: ApiKey, modelId: TranscriptionModelId) => registryOf(key).transcriptionModel(modelId);
