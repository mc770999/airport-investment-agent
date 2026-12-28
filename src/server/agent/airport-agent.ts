import { isStepCount, type LanguageModel, ToolLoopAgent } from 'ai';
import type { PlaceNames } from '@/server/modules/airports/public';
import { agentSettings } from './config';
import { AGENT_INSTRUCTIONS } from './instructions';
import { airportTools } from './tools';

export const createAirportAgent = (model: LanguageModel, names: PlaceNames) =>
  new ToolLoopAgent({ model, instructions: AGENT_INSTRUCTIONS, tools: airportTools(names), stopWhen: isStepCount(agentSettings.answer.maxSteps), providerOptions: { openai: { store: false } } });
