import type { z } from 'zod';
import type { messageFolderSchema, resultFileSchema, shownTableSchema } from '../schemas/file-schema';

export type MessageFolder = z.infer<typeof messageFolderSchema>;
export type ResultFile = z.infer<typeof resultFileSchema>;
export type ShownTable = z.infer<typeof shownTableSchema>;
