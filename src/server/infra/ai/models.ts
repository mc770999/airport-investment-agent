import 'server-only';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createProviderRegistry } from 'ai';
import type { AiModelId, TranscriptionModelId } from '@/common/data/ai-providers';
import type { ApiKey } from '@/common/types/api-key';
import { aiSettings } from './config';

const registryOf = ({ apiKey }: ApiKey) =>
  createProviderRegistry({
    google: createGoogle({ apiKey }),
    openai: createOpenAI({ apiKey }),
    anthropic: createAnthropic({ apiKey }),
    openrouter: createOpenAICompatible({ name: 'openrouter', baseURL: aiSettings.openRouter.apiUrl, apiKey }),
  });

export const createModel = (key: ApiKey, modelId: AiModelId) => registryOf(key).languageModel(modelId);
export const createTranscriptionModel = (key: ApiKey, modelId: TranscriptionModelId) => registryOf(key).transcriptionModel(modelId);
