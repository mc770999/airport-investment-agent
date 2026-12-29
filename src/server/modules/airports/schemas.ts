import { z } from 'zod';
import { chosenCongestionWeightsSchema, congestionQuestionSchema, congestionSchema, rememberedCongestionWeightsSchema } from '@/common/schemas/congestion-schema';
import { airportCodeSchema, chosenLongFlightRulesSchema, longFlightRulesChangeSchema, longFlightRulesSchema, longFlightSettingsSchema, longFlightsSchema } from '@/common/schemas/long-flight-schema';
import { rankingSchema } from '@/common/schemas/ranking-schema';
import { dataPeriodsSchema, methodSettingsSchema } from '@/common/schemas/method-schema';
import { regionSchema } from '@/common/schemas/region-schema';
import { scoringRuleSchema } from '@/common/schemas/scoring-rule-schema';
import { chosenVeryFullLimitSchema, unmetDemandSchema, veryFullPercentSchema, veryFullSettingsSchema } from '@/common/schemas/unmet-demand-schema';
import { chosenWeightsSchema, weightsSchema } from '@/common/schemas/weights-schema';

export const scoringRulesSchema = { input: z.void(), output: z.array(scoringRuleSchema) };
export const methodSettingsActionSchema = { input: z.void(), output: methodSettingsSchema };
export const dataPeriodsActionSchema = { input: z.void(), output: dataPeriodsSchema };
export const regionsSchema = { input: z.void(), output: z.array(regionSchema) };
export const setWeightsSchema = { input: chosenWeightsSchema, output: weightsSchema };
export const rankExpansionCandidatesSchema = { input: z.object({ region: z.string(), weights: weightsSchema.optional() }), output: rankingSchema };
export const longFlightSettingsActionSchema = { input: z.void(), output: longFlightSettingsSchema };
export const setLongFlightRulesSchema = { input: z.object({ asked: chosenLongFlightRulesSchema, current: longFlightRulesSchema.optional() }), output: longFlightRulesChangeSchema };
export const calculateLongFlightShareSchema = { input: z.object({ airport: airportCodeSchema, rules: longFlightRulesSchema.optional() }), output: longFlightsSchema };
export const setCongestionWeightsSchema = { input: chosenCongestionWeightsSchema, output: rememberedCongestionWeightsSchema };
export const compareCongestionSchema = { input: congestionQuestionSchema.extend({ chosenWeights: rememberedCongestionWeightsSchema.optional() }), output: congestionSchema };
export const veryFullSettingsActionSchema = { input: z.void(), output: veryFullSettingsSchema };
export const setVeryFullLimitSchema = { input: chosenVeryFullLimitSchema, output: veryFullPercentSchema };
export const estimateUnmetDemandSchema = { input: z.object({ airport: airportCodeSchema, veryFullPercent: veryFullPercentSchema.optional() }), output: unmetDemandSchema };
export const updateTrafficSchema = {
  input: z.string().nullable(),
  output: z.object({ months: z.number(), airports: z.number(), firstMonth: z.string(), newestMonth: z.string(), withoutNewestMonth: z.array(z.string()) }),
};
