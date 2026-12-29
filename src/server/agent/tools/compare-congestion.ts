import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { congestionQuestionSchema, rememberedCongestionWeightsSchema } from '@/common/schemas/congestion-schema';
import type { TableResult } from '@/common/types/tool-result';
import { compareCongestion } from '@/server/modules/airports/action';
import { congestionTable } from './congestion-table';

export const compareCongestionTool = tool({
  description: messages.tools.compareCongestion.description,
  inputSchema: congestionQuestionSchema,
  contextSchema: z.object({ chosenWeights: rememberedCongestionWeightsSchema.optional() }),
  execute: async (question, { context }): Promise<ActionResult<TableResult>> => {
    const result = await compareCongestion({ ...question, chosenWeights: context.chosenWeights });
    return result.ok ? { ok: true, data: congestionTable(result.data) } : result;
  },
});
