import { type LanguageModel, ToolLoopAgent } from 'ai';
import { AGENT_INSTRUCTIONS } from './instructions';

export const createAirportAgent = (model: LanguageModel) =>
  new ToolLoopAgent({ model, instructions: AGENT_INSTRUCTIONS, providerOptions: { openai: { store: false } } });
