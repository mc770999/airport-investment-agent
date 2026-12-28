import { isStepCount, type LanguageModel, ToolLoopAgent } from 'ai';
import type { MessageFolder } from '../modules/files/public';
import { agentSettings } from './config';
import { AGENT_INSTRUCTIONS } from './instructions';
import { airportTools } from './tools';

export const createAirportAgent = async (model: LanguageModel, folder: MessageFolder) =>
  new ToolLoopAgent({ model, instructions: AGENT_INSTRUCTIONS, tools: await airportTools(folder), stopWhen: isStepCount(agentSettings.answer.maxSteps), providerOptions: { openai: { store: false } } });
