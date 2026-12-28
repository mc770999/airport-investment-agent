import { google } from '@ai-sdk/google';
import { type InferAgentUIMessage, ToolLoopAgent } from 'ai';

export const airportAgent = new ToolLoopAgent({
  model: google(process.env.AI_MODEL ?? 'gemini-3.8-flash'),
  instructions: `You help analysts at a firm that invests in US airport modernization.
You have no data tools yet. Do not give airport figures or rankings from memory: say that the data is not connected yet.`,
});

export type AirportMessage = InferAgentUIMessage<typeof airportAgent>;
