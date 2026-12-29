import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { airportCodeSchema } from '@/common/schemas/long-flight-schema';
import { veryFullPercentSchema } from '@/common/schemas/unmet-demand-schema';
import type { TableResult } from '@/common/types/tool-result';
import { estimateUnmetDemand } from '@/server/modules/airports/action';
import { unmetDemandTable } from './unmet-demand-table';

export const unmetDemandTool = tool({
  description: messages.tools.unmetDemand.description,
  inputSchema: z.object({ airport: airportCodeSchema }),
  contextSchema: z.object({ veryFullPercent: veryFullPercentSchema.optional() }),
  execute: async ({ airport }, { context }): Promise<ActionResult<TableResult>> => {
    const result = await estimateUnmetDemand({ airport, veryFullPercent: context.veryFullPercent });
    return result.ok ? { ok: true, data: unmetDemandTable(result.data) } : result;
  },
});
