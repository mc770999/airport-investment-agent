import { z } from 'zod';

export const scoringRuleSchema = z.object({ name: z.string(), measure: z.string(), why: z.string(), weight: z.string(), noPoints: z.string(), allPoints: z.string() });

export type ScoringRule = z.infer<typeof scoringRuleSchema>;
