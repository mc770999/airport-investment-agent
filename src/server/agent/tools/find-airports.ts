import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { findAirports, findAirportsInput } from '@/server/modules/airports/public';
import { presentAirports } from './present-airports';
import { shortVersion } from './short-version';

const run = runAction('findAirports', findAirportsInput, async (input) => presentAirports(await findAirports(input)));

export const findAirportsTool = tool({
  description: messages.tools.findAirports.description,
  inputSchema: findAirportsInput,
  execute: (input): Promise<ActionResult<ToolResult>> => run(input),
  toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
});
