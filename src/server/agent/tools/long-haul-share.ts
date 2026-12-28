import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { longHaulShare, longHaulShareInput } from '@/server/modules/airports/public';
import { presentLongHaul } from './present-long-haul';
import { shortVersion } from './short-version';

const run = runAction('longHaulShare', longHaulShareInput, async (input) => presentLongHaul(await longHaulShare(input)));

export const longHaulShareTool = tool({
  description: messages.tools.longHaulShare.description,
  inputSchema: longHaulShareInput,
  execute: (input): Promise<ActionResult<ToolResult>> => run(input),
  toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
});
