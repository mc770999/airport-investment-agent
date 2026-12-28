import { createGoogle } from '@ai-sdk/google';
import { ToolLoopAgent } from 'ai';
import { AGENT_INSTRUCTIONS, DEFAULT_MODEL } from './constants';

export const createAirportAgent = (apiKey: string) =>
  new ToolLoopAgent({
    model: createGoogle({ apiKey })(process.env.AI_MODEL ?? DEFAULT_MODEL),
    instructions: AGENT_INSTRUCTIONS,
  });
