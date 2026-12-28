import { isStepCount, type LanguageModel, type StepResult, ToolLoopAgent } from 'ai';
import { AnswerFailedError } from '@/common/errors/errors';
import { getRegions, getScoringRules } from '@/server/modules/airports/action';
import { agentSettings } from './config';
import { agentInstructions } from './instructions';
import { type AgentState, toolsContextFrom, weightsIn } from './state';
import { airportTools } from './tools';

type AirportTools = ReturnType<typeof airportTools>;
type Step = StepResult<AirportTools, AgentState>;

const waitsForChoice = ({ steps }: { steps: Step[] }) => steps[steps.length - 1].toolResults.some(({ toolName }) => toolName === 'offerChoices');

const newWeightsIn = (step?: Step) => step?.toolResults.flatMap((result) => (result.toolName === 'setWeights' && !result.dynamic ? (weightsIn(result.output) ?? []) : [])).at(-1);

function prepareStep({ steps, stepNumber, runtimeContext }: { steps: Step[]; stepNumber: number; runtimeContext: AgentState }) {
  const lastStep = steps.at(-1);
  const newWeights = newWeightsIn(lastStep);
  const state = newWeights ? { weights: newWeights } : runtimeContext;
  const rankedWithOldWeights = newWeights && lastStep?.toolResults.some(({ toolName }) => toolName === 'rankCandidates');
  return { runtimeContext: state, toolsContext: toolsContextFrom(state), ...toolChoiceFor(stepNumber, Boolean(rankedWithOldWeights)) };
}

function toolChoiceFor(stepNumber: number, rankAgain: boolean) {
  if (stepNumber === agentSettings.answer.maxSteps - 1) return { toolChoice: 'none' as const };
  return rankAgain ? { toolChoice: { type: 'tool' as const, toolName: 'rankCandidates' as const } } : {};
}

export async function createAirportAgent(model: LanguageModel, state: AgentState) {
  const [ourRules, regions] = await Promise.all([getScoringRules(), getRegions()]);
  if (!ourRules.ok || !regions.ok) throw new AnswerFailedError();

  return new ToolLoopAgent({
    model, instructions: agentInstructions(ourRules.data), tools: airportTools(regions.data), stopWhen: [isStepCount(agentSettings.answer.maxSteps), waitsForChoice],
    runtimeContext: state, toolsContext: toolsContextFrom(state), prepareStep,
    providerOptions: { openai: { store: false, parallelToolCalls: false }, anthropic: { disableParallelToolUse: true } },
  });
}
