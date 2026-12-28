import type { InferAgentUIMessage, UIMessage } from 'ai';
import type { createAirportAgent } from '@/server/agent/airport-agent';

type AgentMessage = InferAgentUIMessage<Awaited<ReturnType<typeof createAirportAgent>>>;

export type AirportDataParts = {
  apiKey: { status: 'needed' } | { status: 'saved'; providerName: string };
};

export type MessageAction = 'copy' | 'edit' | 'retry';
export type MessageView = { sentAt: string; actions: MessageAction[] };

export type AirportMessage = AgentMessage extends UIMessage<unknown, never, infer Tools> ? UIMessage<MessageView, AirportDataParts, Tools> : never;
