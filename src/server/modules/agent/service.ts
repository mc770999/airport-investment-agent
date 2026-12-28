import { google } from '@ai-sdk/google';
import { ToolLoopAgent } from 'ai';
import { AGENT_INSTRUCTIONS, DEFAULT_MODEL } from './constants';

export const airportAgent = new ToolLoopAgent({
  model: google(process.env.AI_MODEL ?? DEFAULT_MODEL),
  instructions: AGENT_INSTRUCTIONS,
});
