import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { runSafely } from '@/server/infra/run-action';
import { createReportFile, createTableFile, type MessageFolder, reportFileInput, tableFileInput } from '@/server/modules/files/public';

export const createTableFileTool = (folder: MessageFolder) =>
  tool({
    description: messages.tools.createTableFile.description,
    inputSchema: tableFileInput,
    execute: (file): Promise<ActionResult<ToolResult>> => runSafely('createTableFile', () => createTableFile(folder, file)),
  });

export const createReportFileTool = (folder: MessageFolder) =>
  tool({
    description: messages.tools.createReportFile.description,
    inputSchema: reportFileInput,
    execute: (file): Promise<ActionResult<ToolResult>> => runSafely('createReportFile', () => createReportFile(folder, file)),
  });
