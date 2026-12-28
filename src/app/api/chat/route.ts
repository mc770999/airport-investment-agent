import { createAgentUIStreamResponse } from 'ai';
import { API_KEY_NEEDED } from '@/common/data/ai-provider';
import { readApiKeyCookie } from '@/server/infra/ai/api-key-cookie';
import { hideApiKeys } from '@/server/infra/ai/hide-api-keys';
import { createModel, isApiKeyError, serverApiKey } from '@/server/infra/ai/provider';
import { createAirportAgent } from '@/server/modules/agent/public';

export const maxDuration = 60;

export async function POST(request: Request) {
  const apiKey = (await readApiKeyCookie()) ?? serverApiKey;
  if (!apiKey) return new Response(API_KEY_NEEDED, { status: 401 });

  const { messages } = await request.json();
  return createAgentUIStreamResponse({
    agent: createAirportAgent(createModel(apiKey)),
    uiMessages: hideApiKeys(messages),
    abortSignal: request.signal,
    onError: (error) => (isApiKeyError(error) ? API_KEY_NEEDED : 'The answer could not be completed. Try again.'),
  });
}
