import type { z } from 'zod';
import type { createReportFileSchema, createTableFileSchema, exportResultSchema } from './schemas';

export type ExportResultInput = z.infer<typeof exportResultSchema.input>;
export type CreateTableFileInput = z.infer<typeof createTableFileSchema.input>;
export type CreateReportFileInput = z.infer<typeof createReportFileSchema.input>;
