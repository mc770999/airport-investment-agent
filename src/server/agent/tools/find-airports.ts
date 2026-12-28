import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runAction } from '@/server/infra/run-action';
import { findAirports, findAirportsInput, type PlaceNames } from '@/server/modules/airports/public';
import { presentAirports } from './present-airports';
import { shortVersion } from './short-version';

export function findAirportsTool(names: PlaceNames) {
  const inputSchema = findAirportsInput(names);
  const run = runAction('findAirports', inputSchema, async (input) => presentAirports(await findAirports(input)));
  return tool({
    description: messages.tools.findAirports.description,
    inputSchema,
    execute: (input): Promise<ActionResult<ToolResult>> => run(input),
    toModelOutput: ({ output }) => ({ type: 'json', value: shortVersion(output) }),
  });
}
