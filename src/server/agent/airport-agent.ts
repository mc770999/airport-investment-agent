import { isStepCount, type LanguageModel, type StepResult, ToolLoopAgent } from 'ai';
import { AnswerFailedError } from '@/common/errors/errors';
import type { MessageFolder } from '@/common/types/file';
import { getLongFlightSettings, getRegions, getScoringRules, getVeryFullSettings } from '@/server/modules/airports/action';
import { agentSettings } from './config';
import { agentInstructions } from './instructions';
import { type AgentState, shownTable, stateChangeIn, TOOLS_USING_STATE, toolsContextFrom } from './state';
import { airportTools } from './tools';

type AirportTools = ReturnType<typeof airportTools>;
type Step = StepResult<AirportTools, AgentState>;

const waitsForChoice = ({ steps }: { steps: Step[] }) => steps[steps.length - 1].toolResults.some(({ toolName }) => toolName === 'offerChoices');

const stateChangesIn = (results: Step['toolResults']): AgentState =>
  Object.assign({}, ...results.map((result) => (!result.dynamic && (result.toolName === 'setWeights' || result.toolName === 'setLongFlightRules' || result.toolName === 'setCongestionWeights' || result.toolName === 'setVeryFullLimit') ? stateChangeIn(result.output) : {})));

const tablesFrom = (results: Step['toolResults']) =>
  results.flatMap((result) => (!result.dynamic && (result.toolName === 'rankCandidates' || result.toolName === 'longFlightShare' || result.toolName === 'compareCongestion' || result.toolName === 'unmetDemand') ? shownTable(result.toolName, result.output) : []));

const called = ({ toolResults }: Step, name: string) => toolResults.some(({ toolName }) => toolName === name);
const changedBy = ({ toolResults }: Step, setter: string) => Object.keys(stateChangesIn(toolResults.filter(({ toolName }) => toolName === setter))).length > 0;

function toolWithOldState(steps: Step[]) {
  return Object.entries(TOOLS_USING_STATE).find(([setter, user]) => {
    const changedAt = steps.findLastIndex((step) => changedBy(step, setter));
    return changedAt >= 0 && called(steps[changedAt], user) && !steps.slice(changedAt + 1).some((step) => called(step, user));
  })?.[1];
}

function prepareStep({ steps, stepNumber, runtimeContext }: { steps: Step[]; stepNumber: number; runtimeContext: AgentState }) {
  const results = steps.at(-1)?.toolResults ?? [];
  const state = { ...runtimeContext, ...stateChangesIn(results), tables: [...(runtimeContext.tables ?? []), ...tablesFrom(results)] };
  return { runtimeContext: state, toolsContext: toolsContextFrom(state), ...toolChoiceFor(stepNumber, toolWithOldState(steps)) };
}

function toolChoiceFor(stepNumber: number, runAgain?: (typeof TOOLS_USING_STATE)[keyof typeof TOOLS_USING_STATE]) {
  if (stepNumber === agentSettings.answer.maxSteps - 1) return { toolChoice: 'none' as const };
  return runAgain ? { toolChoice: { type: 'tool' as const, toolName: runAgain } } : {};
}

export async function createAirportAgent(model: LanguageModel, state: AgentState, folder: MessageFolder) {
  const [ourRules, regions, longFlights, veryFull] = await Promise.all([getScoringRules(), getRegions(), getLongFlightSettings(), getVeryFullSettings()]);
  if (!ourRules.ok || !regions.ok || !longFlights.ok || !veryFull.ok) throw new AnswerFailedError();

  return new ToolLoopAgent({
    model, instructions: agentInstructions(ourRules.data, longFlights.data, veryFull.data), tools: airportTools(regions.data, folder), stopWhen: [isStepCount(agentSettings.answer.maxSteps), waitsForChoice],
    runtimeContext: state, toolsContext: toolsContextFrom(state), prepareStep,
    providerOptions: { openai: { store: false, parallelToolCalls: false }, anthropic: { disableParallelToolUse: true }, openrouter: { parallel_tool_calls: false } },
  });
}
