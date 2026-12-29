import 'server-only';
import { tool } from 'ai';
import messages from '@/common/messages/en.json';
import { reportFileSchema, tableFileSchema } from '@/common/schemas/file-schema';
import type { MessageFolder } from '@/common/types/file';
import { createReportFile, createTableFile } from '@/server/modules/files/action';

export const createTableFileTool = (folder: MessageFolder) =>
  tool({ description: messages.tools.createTableFile.description, inputSchema: tableFileSchema, execute: async (file) => createTableFile({ folder, file }) });

export const createReportFileTool = (folder: MessageFolder) =>
  tool({ description: messages.tools.createReportFile.description, inputSchema: reportFileSchema, execute: async (file) => createReportFile({ folder, file }) });
