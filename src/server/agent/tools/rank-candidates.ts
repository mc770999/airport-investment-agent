import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { Region } from '@/common/schemas/region-schema';
import { fillText } from '@/common/lib/fill-text';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { weightsSchema } from '@/common/schemas/weights-schema';
import { rankCandidates } from '@/server/modules/airports/action';
import { candidatesTable } from './candidates-table';

const text = messages.tools.rankCandidates;

const regionInput = (regions: Region[]) =>
  z.enum(regions.map(({ name }) => name)).describe(fillText(text.input.region, { regions: regions.map(({ name, states }) => `${name}: ${states.join(' ')}.`).join(' ') }));

export const rankCandidatesTool = (regions: Region[]) => tool({
  description: text.description,
  inputSchema: z.object({ region: regionInput(regions) }),
  contextSchema: z.object({ weights: weightsSchema.optional() }),
  execute: async ({ region }, { context }): Promise<ActionResult<TableResult>> => {
    const result = await rankCandidates({ region, weights: context.weights });
    return result.ok ? { ok: true, data: candidatesTable(result.data) } : result;
  },
});
