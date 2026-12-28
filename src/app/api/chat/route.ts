import { createAgentUIStreamResponse } from 'ai';
import { airportAgent } from '@/server/modules/agent/public';

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY)
    return new Response('Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local and restart the app.', { status: 503 });

  const { messages } = await request.json();
  return createAgentUIStreamResponse({
    agent: airportAgent,
    uiMessages: messages,
    abortSignal: request.signal,
  });
}
