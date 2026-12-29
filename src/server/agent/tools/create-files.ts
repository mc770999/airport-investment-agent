import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { chosenResultSchema, reportFileSchema, shownTableSchema, tableFileSchema } from '@/common/schemas/file-schema';
import type { MessageFolder } from '@/common/types/file';
import { createReportFile, createTableFile, exportResult } from '@/server/modules/files/action';

export function fileTools(folder: MessageFolder) {
  let created = 0;
  const nextPlace = () => ({ folder, number: ++created });

  return {
    exportResult: tool({
      description: messages.tools.exportResult.description,
      inputSchema: chosenResultSchema,
      contextSchema: z.object({ tables: z.array(shownTableSchema) }),
      execute: async ({ result, newerResults, ...file }, { context }) =>
        exportResult({ ...nextPlace(), file, table: context.tables.filter(({ tool: returnedBy }) => returnedBy === result).at(-1 - newerResults)?.table }),
    }),
    createTableFile: tool({ description: messages.tools.createTableFile.description, inputSchema: tableFileSchema, execute: async (file) => createTableFile({ ...nextPlace(), file }) }),
    createReportFile: tool({ description: messages.tools.createReportFile.description, inputSchema: reportFileSchema, execute: async (file) => createReportFile({ ...nextPlace(), file }) }),
  };
}
