import { z } from 'zod';
import { rankingSchema } from '@/common/schemas/ranking-schema';
import { regionSchema } from '@/common/schemas/region-schema';
import { scoringRuleSchema } from '@/common/schemas/scoring-rule-schema';
import { chosenWeightsSchema, weightsSchema } from '@/common/schemas/weights-schema';

export const scoringRulesSchema = { input: z.void(), output: z.array(scoringRuleSchema) };
export const regionsSchema = { input: z.void(), output: z.array(regionSchema) };
export const setWeightsSchema = { input: chosenWeightsSchema, output: weightsSchema };
export const rankCandidatesSchema = { input: z.object({ region: z.string(), weights: weightsSchema.optional() }), output: rankingSchema };

export type RankCandidatesInput = z.infer<typeof rankCandidatesSchema.input>;
