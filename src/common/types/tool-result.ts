import type { z } from 'zod';
import type { tableResultSchema, choicesResultSchema, weightsResultSchema } from '../schemas/tool-result-schema';

export type TableResult = z.infer<typeof tableResultSchema>;
export type ChoicesResult = z.infer<typeof choicesResultSchema>;
export type WeightsResult = z.infer<typeof weightsResultSchema>;
