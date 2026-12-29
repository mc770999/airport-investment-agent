import type { z } from 'zod';
import type { createReportFileSchema, createTableFileSchema } from './schemas';

export type CreateTableFileInput = z.infer<typeof createTableFileSchema.input>;
export type CreateReportFileInput = z.infer<typeof createReportFileSchema.input>;
