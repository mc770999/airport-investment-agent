import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { airportCodeSchema, longFlightRulesSchema } from '@/common/schemas/long-flight-schema';
import type { TableResult } from '@/common/types/tool-result';
import { calculateLongFlightShare } from '@/server/modules/airports/action';
import { longFlightTable } from './long-flight-table';

export const longFlightShareTool = tool({
  description: messages.tools.longFlightShare.description,
  inputSchema: z.object({ airport: airportCodeSchema }),
  contextSchema: z.object({ rules: longFlightRulesSchema.optional() }),
  execute: async ({ airport }, { context }): Promise<ActionResult<TableResult>> => {
    const result = await calculateLongFlightShare({ airport, rules: context.rules });
    return result.ok ? { ok: true, data: longFlightTable(result.data) } : result;
  },
});
