import type { InferAgentUIMessage } from 'ai';
import type { airportAgent } from '@/server/modules/agent/public';

export type AirportMessage = InferAgentUIMessage<typeof airportAgent>;
