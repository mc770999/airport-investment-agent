import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { weightsSchema } from '@/common/schemas/weights-schema';
import { rankCandidates } from '@/server/modules/airports/action';
import { candidatesTable } from './candidates-table';

export const rankCandidatesTool = tool({
  description: messages.tools.rankCandidates.description,
  inputSchema: z.object({}),
  contextSchema: z.object({ weights: weightsSchema.optional() }),
  execute: async (_, { context }): Promise<ActionResult<TableResult>> => {
    const result = await rankCandidates(context.weights);
    return result.ok ? { ok: true, data: candidatesTable(result.data) } : result;
  },
});
