import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { congestionQuestionSchema } from '@/common/schemas/congestion-schema';
import type { TableResult } from '@/common/types/tool-result';
import { compareCongestion } from '@/server/modules/airports/action';
import { congestionTable } from './congestion-table';

export const compareCongestionTool = tool({
  description: messages.tools.compareCongestion.description,
  inputSchema: congestionQuestionSchema,
  execute: async (question): Promise<ActionResult<TableResult>> => {
    const result = await compareCongestion(question);
    return result.ok ? { ok: true, data: congestionTable(result.data) } : result;
  },
});
