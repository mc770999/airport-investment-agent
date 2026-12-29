import { z } from 'zod';
import { messageFolderSchema, reportFileSchema, tableFileSchema } from '@/common/schemas/file-schema';
import { fileResultSchema } from '@/common/schemas/tool-result-schema';

export const createTableFileSchema = { input: z.object({ folder: messageFolderSchema, file: tableFileSchema }), output: fileResultSchema };
export const createReportFileSchema = { input: z.object({ folder: messageFolderSchema, file: reportFileSchema }), output: fileResultSchema };
