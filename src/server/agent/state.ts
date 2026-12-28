import type { ActionResult } from '@/common/errors/action-result';
import type { WeightsResult } from '@/common/schemas/tool-result-schema';
import type { AirportMessage } from '@/common/types/airport-message';
import { ourWeights, type Weights } from '@/server/modules/airports/public';

export type AgentState = { weights: Weights };

export const weightsIn = (output: ActionResult<WeightsResult>) => (output.ok ? output.data.weights : undefined);

export function stateFrom(messages: AirportMessage[]): AgentState {
  const chosen = messages.flatMap(({ parts }) => parts.flatMap((part) => (part.type === 'tool-setWeights' && part.state === 'output-available' ? (weightsIn(part.output) ?? []) : [])));
  return { weights: chosen.at(-1) ?? ourWeights() };
}

export const toolsContextFrom = ({ weights }: AgentState) => ({ rankCandidates: { weights } });
