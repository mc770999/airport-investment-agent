import type { ActionResult } from '@/common/errors/action-result';
import type { CongestionWeightsResult, LongFlightRulesResult, TableResult, WeightsResult } from '@/common/types/tool-result';
import type { LongFlightRules } from '@/common/types/long-flight';
import type { Weights } from '@/common/types/weights';
import type { RememberedCongestionWeights } from '@/common/types/congestion';
import type { ShownTable } from '@/common/types/file';
import type { AirportMessage } from '@/common/types/airport-message';

export type AgentState = { weights?: Weights; longFlightRules?: LongFlightRules; congestionWeights?: RememberedCongestionWeights; tables?: ShownTable[] };

export const TOOLS_USING_STATE = { setWeights: 'rankCandidates', setLongFlightRules: 'longFlightShare', setCongestionWeights: 'compareCongestion' } as const;

export function stateChangeIn(output: ActionResult<WeightsResult | LongFlightRulesResult | CongestionWeightsResult>): AgentState {
  if (!output.ok) return {};
  const { data } = output;
  if (data.kind === 'weights') return { weights: data.weights };
  return data.kind === 'longFlightRules' ? { longFlightRules: data.rules } : { congestionWeights: { weights: data.weights, chosenByAi: data.chosenByAi } };
}

export const shownTable = (tool: ShownTable['tool'], output: ActionResult<TableResult>): ShownTable[] => (output.ok ? [{ tool, table: output.data }] : []);

const tablesIn = (messages: AirportMessage[]) =>
  messages.flatMap(({ parts }) => parts.flatMap((part) => {
    if (!('state' in part) || part.state !== 'output-available') return [];
    switch (part.type) {
      case 'tool-rankCandidates': return shownTable('rankCandidates', part.output);
      case 'tool-longFlightShare': return shownTable('longFlightShare', part.output);
      case 'tool-compareCongestion': return shownTable('compareCongestion', part.output);
      default: return [];
    }
  }));

export const stateFrom = (messages: AirportMessage[]): AgentState =>
  Object.assign({ tables: tablesIn(messages) }, ...messages.flatMap(({ parts }) => parts.map((part) => ((part.type === 'tool-setWeights' || part.type === 'tool-setLongFlightRules' || part.type === 'tool-setCongestionWeights') && part.state === 'output-available' ? stateChangeIn(part.output) : {}))));

export const toolsContextFrom = ({ weights, longFlightRules, congestionWeights, tables = [] }: AgentState) => ({ rankCandidates: { weights }, setLongFlightRules: { rules: longFlightRules }, longFlightShare: { rules: longFlightRules }, compareCongestion: { chosenWeights: congestionWeights }, exportResult: { tables } });
