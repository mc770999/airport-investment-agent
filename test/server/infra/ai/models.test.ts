import { generateText, tool } from 'ai';
import { beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { AI_MODEL_IDS, type AiModelId, providerOfModel } from '@/common/data/ai-providers';
import { FAKE_KEYS } from '../../../fake-keys';
import { createModel } from '@/server/infra/ai/models';

const request = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('{}', { status: 500 }));

beforeEach(() => {
  request.mockClear();
  vi.stubGlobal('fetch', request);
});

async function sentFor(modelId: AiModelId) {
  const { id } = providerOfModel(modelId);
  const apiKey = FAKE_KEYS.find(([provider]) => provider === id)?.[1] ?? '';
  await generateText({
    model: createModel({ provider: id, apiKey }, modelId),
    prompt: 'Which airports?',
    tools: { findAirports: tool({ inputSchema: z.object({}) }) },
    toolChoice: { type: 'tool', toolName: 'findAirports' },
    providerOptions: { openrouter: { parallel_tool_calls: false } },
    maxRetries: 0,
  }).catch(() => undefined);
  return JSON.parse(String(request.mock.calls[0][1]?.body));
}

const GLM = 'z-ai/glm-5.3:free';
const NEMOTRON = 'nvidia/nemotron-3-ultra-550b-a55b:free';
const GEMMA = 'google/gemma-4-31b-it:free';

test.each([
  [GLM, [GLM, NEMOTRON, GEMMA]],
  [NEMOTRON, [NEMOTRON, GLM, GEMMA]],
  [GEMMA, [GEMMA, GLM, NEMOTRON]],
])('OpenRouter is asked for %s first and then for the other free models', async (chosen, order) => {
  const body = await sentFor(`openrouter:${chosen}` as AiModelId);
  expect(body.model).toBe(chosen);
  expect(body.models).toEqual(order);
  expect(body.parallel_tool_calls).toBe(false);
  expect(body.tool_choice).toEqual({ type: 'function', function: { name: 'findAirports' } });
});

test.each(AI_MODEL_IDS.filter((id) => !id.startsWith('openrouter:')))('%s is sent no fallback models', async (modelId) => {
  expect(await sentFor(modelId)).not.toHaveProperty('models');
});
