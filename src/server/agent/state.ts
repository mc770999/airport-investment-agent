import type { ActionResult } from '@/common/errors/action-result';
import type { LongFlightRulesResult, WeightsResult } from '@/common/types/tool-result';
import type { LongFlightRules } from '@/common/types/long-flight';
import type { Weights } from '@/common/types/weights';
import type { AirportMessage } from '@/common/types/airport-message';

export type AgentState = { weights?: Weights; longFlightRules?: LongFlightRules };

export const TOOLS_USING_STATE = { setWeights: 'rankCandidates', setLongFlightRules: 'longFlightShare' } as const;

export function stateChangeIn(output: ActionResult<WeightsResult | LongFlightRulesResult>): AgentState {
  if (!output.ok) return {};
  return output.data.kind === 'weights' ? { weights: output.data.weights } : { longFlightRules: output.data.rules };
}

export const stateFrom = (messages: AirportMessage[]): AgentState =>
  Object.assign({}, ...messages.flatMap(({ parts }) => parts.map((part) => ((part.type === 'tool-setWeights' || part.type === 'tool-setLongFlightRules') && part.state === 'output-available' ? stateChangeIn(part.output) : {}))));

export const toolsContextFrom = ({ weights, longFlightRules }: AgentState) => ({ rankCandidates: { weights }, setLongFlightRules: { rules: longFlightRules }, longFlightShare: { rules: longFlightRules } });
