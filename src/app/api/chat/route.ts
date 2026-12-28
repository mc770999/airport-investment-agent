import { createAgentUIStreamResponse } from 'ai';
import { API_KEY_NEEDED, hideApiKeys } from '@/common/data/ai-providers';
import messages from '@/common/messages/en.json';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import { readApiKeyCookie } from '@/server/infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '@/server/infra/ai/api-key-errors';
import { createModel } from '@/server/infra/ai/models';
import { createAirportAgent, describeHiddenParts } from '@/server/modules/agent/public';

export const maxDuration = 60;

const GOOGLE_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const serverKey: ApiKey | undefined = GOOGLE_KEY ? { provider: 'google', apiKey: GOOGLE_KEY } : undefined;

function errorForUser(error: unknown) {
  if (isKeyRefused(error)) return API_KEY_NEEDED;
  if (isLimitReached(error)) return messages.errors.keyLimit;
  return messages.errors.answerFailed;
}

export async function POST(request: Request) {
  const apiKey = (await readApiKeyCookie()) ?? serverKey;
  if (!apiKey) return new Response(API_KEY_NEEDED, { status: 401 });

  const { messages: conversation } = JSON.parse(hideApiKeys(await request.text()));
  return createAgentUIStreamResponse({
    agent: createAirportAgent(createModel(apiKey)),
    uiMessages: describeHiddenParts(conversation),
    abortSignal: request.signal,
    onError: errorForUser,
  });
}
