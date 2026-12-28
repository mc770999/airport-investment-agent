import type { InferAgentUIMessage } from 'ai';
import type { createAirportAgent } from '@/server/modules/agent/public';

export type AirportMessage = InferAgentUIMessage<ReturnType<typeof createAirportAgent>>;
