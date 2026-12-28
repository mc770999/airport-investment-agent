import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runSafely } from '@/server/infra/run-action';
import { rankCandidates, rankCandidatesInput } from '@/server/modules/airports/public';
import { presentCandidates } from './present-candidates';

export const rankCandidatesTool = tool({
  description: messages.tools.rankCandidates.description,
  inputSchema: rankCandidatesInput,
  execute: (input): Promise<ActionResult<ToolResult>> => runSafely('rankCandidates', async () => presentCandidates(await rankCandidates(input))),
});
