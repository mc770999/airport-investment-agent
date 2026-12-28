import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { rankCandidates, rankCandidatesInput } from '@/server/modules/airports/public';
import { presentCandidates } from './present-candidates';
import { shortVersion } from './short-version';

const run = runAction('rankCandidates', rankCandidatesInput, async (input) => presentCandidates(await rankCandidates(input)));

export const rankCandidatesTool = tool({
  description: messages.tools.rankCandidates.description,
  inputSchema: rankCandidatesInput,
  execute: (input): Promise<ActionResult<ToolResult>> => run(input),
  toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
});
