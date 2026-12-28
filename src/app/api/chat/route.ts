import { createAgentUIStreamResponse } from 'ai';
import { KEY_NEEDED } from '@/common/data/gemini-key';
import { createAirportAgent } from '@/server/modules/agent/public';
import { hideKeys, isKeyError, readGeminiKey } from '@/server/modules/gemini-key/public';

export const maxDuration = 60;

export async function POST(request: Request) {
  const apiKey = await readGeminiKey();
  if (!apiKey) return new Response(KEY_NEEDED, { status: 401 });

  const { messages } = await request.json();
  return createAgentUIStreamResponse({
    agent: createAirportAgent(apiKey),
    uiMessages: hideKeys(messages),
    abortSignal: request.signal,
    onError: (error) => (isKeyError(error) ? KEY_NEEDED : 'The answer could not be completed. Try again.'),
  });
}
