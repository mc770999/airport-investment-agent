import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { compareCongestion, compareCongestionInput } from '@/server/modules/airports/public';
import { presentCongestion } from './present-congestion';
import { shortVersion } from './short-version';

const run = runAction('compareCongestion', compareCongestionInput, async (input) => presentCongestion(await compareCongestion(input)));

export const compareCongestionTool = tool({
  description: messages.tools.compareCongestion.description,
  inputSchema: compareCongestionInput,
  execute: (input): Promise<ActionResult<ToolResult>> => run(input),
  toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
});
