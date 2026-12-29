import type { z } from 'zod';
import type { congestionAirportSchema, congestionMeasureSchema, congestionSchema, congestionVerdictSchema, congestionWeightsSchema, measureComparisonSchema, measureValueSchema, rememberedCongestionWeightsSchema } from '../schemas/congestion-schema';

export type CongestionMeasure = z.infer<typeof congestionMeasureSchema>;
export type CongestionVerdict = z.infer<typeof congestionVerdictSchema>;
export type CongestionAirport = z.infer<typeof congestionAirportSchema>;
export type MeasureValue = z.infer<typeof measureValueSchema>;
export type MeasureComparison = z.infer<typeof measureComparisonSchema>;
export type Congestion = z.infer<typeof congestionSchema>;
export type CongestionWeights = z.infer<typeof congestionWeightsSchema>;
export type RememberedCongestionWeights = z.infer<typeof rememberedCongestionWeightsSchema>;
