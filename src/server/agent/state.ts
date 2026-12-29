import type { ActionResult } from '@/common/errors/action-result';
import type { CongestionWeightsResult, LongFlightRulesResult, VeryFullLimitResult, WeightsResult } from '@/common/types/tool-result';
import type { LongFlightRules } from '@/common/types/long-flight';
import type { Weights } from '@/common/types/weights';
import type { RememberedCongestionWeights } from '@/common/types/congestion';
import type { AirportMessage } from '@/common/types/airport-message';

export type AgentState = { weights?: Weights; longFlightRules?: LongFlightRules; congestionWeights?: RememberedCongestionWeights; veryFullPercent?: number };

export const TOOLS_USING_STATE = { setWeights: 'rankCandidates', setLongFlightRules: 'longFlightShare', setCongestionWeights: 'compareCongestion', setVeryFullLimit: 'unmetDemand' } as const;

export function stateChangeIn(output: ActionResult<WeightsResult | LongFlightRulesResult | CongestionWeightsResult | VeryFullLimitResult>): AgentState {
  if (!output.ok) return {};
  const { data } = output;
  if (data.kind === 'weights') return { weights: data.weights };
  if (data.kind === 'veryFullLimit') return { veryFullPercent: data.percent };
  return data.kind === 'longFlightRules' ? { longFlightRules: data.rules } : { congestionWeights: { weights: data.weights, chosenByAi: data.chosenByAi } };
}

export const stateFrom = (messages: AirportMessage[]): AgentState =>
  Object.assign({}, ...messages.flatMap(({ parts }) => parts.map((part) => ((part.type === 'tool-setWeights' || part.type === 'tool-setLongFlightRules' || part.type === 'tool-setCongestionWeights' || part.type === 'tool-setVeryFullLimit') && part.state === 'output-available' ? stateChangeIn(part.output) : {}))));

export const toolsContextFrom = ({ weights, longFlightRules, congestionWeights, veryFullPercent }: AgentState) => ({ rankCandidates: { weights }, setLongFlightRules: { rules: longFlightRules }, longFlightShare: { rules: longFlightRules }, compareCongestion: { chosenWeights: congestionWeights }, unmetDemand: { veryFullPercent } });
