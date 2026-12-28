import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { WeightsResult } from '@/common/schemas/tool-result-schema';
import { runSafely } from '@/server/infra/run-action';
import { chooseWeights, chosenWeightsInput } from '@/server/modules/airports/public';
import { weightsText } from './words';

const { description, result } = messages.tools.setWeights;

export const setWeightsTool = tool({
  description,
  inputSchema: chosenWeightsInput,
  execute: (chosen): Promise<ActionResult<WeightsResult>> =>
    runSafely('setWeights', async () => {
      const weights = chooseWeights(chosen);
      return { kind: 'weights', weights, text: fillText(result, { weights: weightsText(weights) }) };
    }),
});
