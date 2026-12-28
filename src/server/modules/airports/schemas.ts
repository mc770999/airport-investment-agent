import { z } from 'zod';
import { rankingSchema } from '@/common/schemas/ranking-schema';
import { regionSchema } from '@/common/schemas/region-schema';
import { scoringRuleSchema } from '@/common/schemas/scoring-rule-schema';
import { chosenWeightsSchema, weightsSchema } from '@/common/schemas/weights-schema';

export const scoringRulesSchema = { input: z.void(), output: z.array(scoringRuleSchema) };
export const setWeightsSchema = { input: chosenWeightsSchema, output: weightsSchema };
export const rankCandidatesSchema = { input: z.object({ region: regionSchema, weights: weightsSchema.optional() }), output: rankingSchema };
export const updateTrafficSchema = {
  input: z.string().nullable(),
  output: z.object({ months: z.number(), airports: z.number(), firstMonth: z.string(), newestMonth: z.string(), withoutNewestMonth: z.array(z.string()) }),
};

export type LoadedTraffic = z.infer<typeof updateTrafficSchema.output>;
export type RankCandidatesInput = z.infer<typeof rankCandidatesSchema.input>;
