import type { z } from 'zod';
import type { tableResultSchema, fileResultSchema, choicesResultSchema, weightsResultSchema, longFlightRulesResultSchema, congestionWeightsResultSchema, veryFullLimitResultSchema } from '../schemas/tool-result-schema';

export type TableResult = z.infer<typeof tableResultSchema>;
export type FileResult = z.infer<typeof fileResultSchema>;
export type ChoicesResult = z.infer<typeof choicesResultSchema>;
export type WeightsResult = z.infer<typeof weightsResultSchema>;
export type LongFlightRulesResult = z.infer<typeof longFlightRulesResultSchema>;
export type CongestionWeightsResult = z.infer<typeof congestionWeightsResultSchema>;
export type VeryFullLimitResult = z.infer<typeof veryFullLimitResultSchema>;
