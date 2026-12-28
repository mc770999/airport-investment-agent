import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { runSafely } from '@/server/infra/run-action';
import { rankCandidates, type Weights } from '@/server/modules/airports/public';
import { candidatesTable } from './candidates-table';

export const rankCandidatesTool = tool({
  description: messages.tools.rankCandidates.description,
  inputSchema: z.object({}),
  contextSchema: z.object({ weights: z.custom<Weights>() }),
  execute: (_, { context }): Promise<ActionResult<TableResult>> => runSafely('rankCandidates', async () => candidatesTable(await rankCandidates(context.weights))),
});
