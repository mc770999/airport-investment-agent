import type { InferAgentUIMessage, UIMessage } from 'ai';
import type { createAirportAgent } from '@/server/modules/agent/public';

type AgentMessage = InferAgentUIMessage<ReturnType<typeof createAirportAgent>>;

export type AirportDataParts = {
  apiKey: { status: 'needed' } | { status: 'saved'; providerName: string };
};

export type AirportMessage = AgentMessage extends UIMessage<infer Metadata, never, infer Tools> ? UIMessage<Metadata, AirportDataParts, Tools> : never;
