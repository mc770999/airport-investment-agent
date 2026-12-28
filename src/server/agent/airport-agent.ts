import { isStepCount, type LanguageModel, type StepResult, ToolLoopAgent } from 'ai';
import { agentSettings } from './config';
import { AGENT_INSTRUCTIONS } from './instructions';
import { airportTools } from './tools';

type AirportTools = Awaited<ReturnType<typeof airportTools>>;

const waitsForChoice = ({ steps }: { steps: StepResult<AirportTools>[] }) => steps[steps.length - 1].toolResults.some(({ toolName }) => toolName === 'offerChoices');

const lastStepWritesText = ({ stepNumber }: { stepNumber: number }) => (stepNumber === agentSettings.answer.maxSteps - 1 ? { toolChoice: 'none' as const } : {});

export const createAirportAgent = async (model: LanguageModel) =>
  new ToolLoopAgent({
    model, instructions: AGENT_INSTRUCTIONS, tools: await airportTools(), stopWhen: [isStepCount(agentSettings.answer.maxSteps), waitsForChoice],
    prepareStep: lastStepWritesText, providerOptions: { openai: { store: false } },
  });
