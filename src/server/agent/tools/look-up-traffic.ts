import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { lookUpTraffic, lookUpTrafficInput } from '@/server/modules/airports/public';
import { presentTraffic } from './present-traffic';
import { shortVersion } from './short-version';

export function lookUpTrafficTool() {
  const inputSchema = lookUpTrafficInput();
  const run = runAction('lookUpTraffic', inputSchema, async (input) => presentTraffic(await lookUpTraffic(input)));
  return tool({
    description: messages.tools.lookUpTraffic.description,
    inputSchema,
    execute: (input): Promise<ActionResult<ToolResult>> => run(input),
    toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
  });
}
