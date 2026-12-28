import { isStepCount, type LanguageModel, ToolLoopAgent } from 'ai';
import { agentSettings } from './config';
import { AGENT_INSTRUCTIONS } from './instructions';
import { airportTools } from './tools';

export const createAirportAgent = async (model: LanguageModel) =>
  new ToolLoopAgent({ model, instructions: AGENT_INSTRUCTIONS, tools: await airportTools(), stopWhen: isStepCount(agentSettings.answer.maxSteps), providerOptions: { openai: { store: false } } });
