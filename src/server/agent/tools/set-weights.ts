import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { WeightsResult } from '@/common/schemas/tool-result-schema';
import { chosenWeightsSchema } from '@/common/schemas/weights-schema';
import { setWeights } from '@/server/modules/airports/action';
import { weightsText } from './words';

const { description, result: text } = messages.tools.setWeights;

export const setWeightsTool = tool({
  description,
  inputSchema: chosenWeightsSchema,
  execute: async (chosen): Promise<ActionResult<WeightsResult>> => {
    const result = await setWeights(chosen);
    return result.ok ? { ok: true, data: { kind: 'weights', weights: result.data, text: fillText(text, { weights: weightsText(result.data) }) } } : result;
  },
});
