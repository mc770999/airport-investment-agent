import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { rankCandidates, rankCandidatesInput, type PlaceNames } from '@/server/modules/airports/public';
import { presentCandidates } from './present-candidates';
import { shortVersion } from './short-version';

export function rankCandidatesTool(names: PlaceNames) {
  const inputSchema = rankCandidatesInput(names);
  const run = runAction('rankCandidates', inputSchema, async (input) => presentCandidates(await rankCandidates(input)));
  return tool({
    description: messages.tools.rankCandidates.description,
    inputSchema,
    execute: (input): Promise<ActionResult<ToolResult>> => run(input),
    toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
  });
}
