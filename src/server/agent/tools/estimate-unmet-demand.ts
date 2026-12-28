import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { estimateUnmetDemand, estimateUnmetDemandInput } from '@/server/modules/airports/public';
import { presentUnmetDemand } from './present-unmet-demand';
import { shortVersion } from './short-version';

const run = runAction('estimateUnmetDemand', estimateUnmetDemandInput, async (input) => presentUnmetDemand(await estimateUnmetDemand(input)));

export const estimateUnmetDemandTool = tool({
  description: messages.tools.estimateUnmetDemand.description,
  inputSchema: estimateUnmetDemandInput,
  execute: (input): Promise<ActionResult<ToolResult>> => run(input),
  toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
});
