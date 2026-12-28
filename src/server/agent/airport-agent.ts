import { isStepCount, type LanguageModel, ToolLoopAgent } from 'ai';
import { AGENT_INSTRUCTIONS } from './instructions';
import { airportTools } from './tools';

const MAX_STEPS = 5;

export const createAirportAgent = (model: LanguageModel) =>
  new ToolLoopAgent({ model, instructions: AGENT_INSTRUCTIONS, tools: airportTools, stopWhen: isStepCount(MAX_STEPS), providerOptions: { openai: { store: false } } });
