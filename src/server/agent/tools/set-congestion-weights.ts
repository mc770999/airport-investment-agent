import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import { chosenCongestionWeightsSchema, congestionMeasureSchema } from '@/common/schemas/congestion-schema';
import type { CongestionWeightsResult } from '@/common/types/tool-result';
import { setCongestionWeights } from '@/server/modules/airports/action';
import { congestionWeightsText } from './words';

const { description, result: text, aiResult } = messages.tools.setCongestionWeights;

export const setCongestionWeightsTool = tool({
  description,
  inputSchema: chosenCongestionWeightsSchema,
  execute: async (asked): Promise<ActionResult<CongestionWeightsResult>> => {
    const result = await setCongestionWeights(asked);
    if (!result.ok) return result;
    const { weights, chosenByAi } = result.data;
    const shown = fillText(chosenByAi ? aiResult : text, { weights: congestionWeightsText(congestionMeasureSchema.options.map((measure) => [measure, weights[measure]])) });
    return { ok: true, data: { kind: 'congestionWeights', weights, chosenByAi, text: shown } };
  },
});
