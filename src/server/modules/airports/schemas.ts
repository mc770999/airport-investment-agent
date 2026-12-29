import { z } from 'zod';
import { chosenCongestionWeightsSchema, congestionQuestionSchema, congestionSchema, rememberedCongestionWeightsSchema } from '@/common/schemas/congestion-schema';
import { airportCodeSchema, chosenLongFlightRulesSchema, longFlightRulesChangeSchema, longFlightRulesSchema, longFlightSettingsSchema, longFlightsSchema } from '@/common/schemas/long-flight-schema';
import { rankingSchema } from '@/common/schemas/ranking-schema';
import { regionSchema } from '@/common/schemas/region-schema';
import { scoringRuleSchema } from '@/common/schemas/scoring-rule-schema';
import { chosenWeightsSchema, weightsSchema } from '@/common/schemas/weights-schema';

export const scoringRulesSchema = { input: z.void(), output: z.array(scoringRuleSchema) };
export const regionsSchema = { input: z.void(), output: z.array(regionSchema) };
export const setWeightsSchema = { input: chosenWeightsSchema, output: weightsSchema };
export const rankCandidatesSchema = { input: z.object({ region: z.string(), weights: weightsSchema.optional() }), output: rankingSchema };
export const longFlightSettingsActionSchema = { input: z.void(), output: longFlightSettingsSchema };
export const setLongFlightRulesSchema = { input: z.object({ asked: chosenLongFlightRulesSchema, current: longFlightRulesSchema.optional() }), output: longFlightRulesChangeSchema };
export const longFlightShareSchema = { input: z.object({ airport: airportCodeSchema, rules: longFlightRulesSchema.optional() }), output: longFlightsSchema };
export const setCongestionWeightsSchema = { input: chosenCongestionWeightsSchema, output: rememberedCongestionWeightsSchema };
export const compareCongestionSchema = { input: congestionQuestionSchema.extend({ chosenWeights: rememberedCongestionWeightsSchema.optional() }), output: congestionSchema };
