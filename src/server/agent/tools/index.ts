import type { Tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import type { ToolResult } from '@/common/schemas/tool-result-schema';

type AirportTools = Record<string, Tool<any, ActionResult<ToolResult>>>;

export const airportTools = async (): Promise<AirportTools> => ({});
