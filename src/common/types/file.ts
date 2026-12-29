import type { z } from 'zod';
import type { messageFolderSchema, reportFileSchema, tableFileSchema } from '../schemas/file-schema';

export type MessageFolder = z.infer<typeof messageFolderSchema>;
export type TableFile = z.infer<typeof tableFileSchema>;
export type ReportFile = z.infer<typeof reportFileSchema>;
