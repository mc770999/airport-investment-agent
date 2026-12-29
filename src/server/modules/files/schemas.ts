import { z } from 'zod';
import { messageFolderSchema, reportFileSchema, resultFileSchema, tableFileSchema } from '@/common/schemas/file-schema';
import { fileResultSchema, tableResultSchema } from '@/common/schemas/tool-result-schema';

/** `number` is the place of the file in the answer, from 1. */
const place = { folder: messageFolderSchema, number: z.number().int().min(1) };

export const exportResultSchema = { input: z.object({ ...place, file: resultFileSchema, table: tableResultSchema.optional() }), output: fileResultSchema };
export const createTableFileSchema = { input: z.object({ ...place, file: tableFileSchema }), output: fileResultSchema };
export const createReportFileSchema = { input: z.object({ ...place, file: reportFileSchema }), output: fileResultSchema };
