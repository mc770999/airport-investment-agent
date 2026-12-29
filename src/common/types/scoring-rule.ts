import type { z } from 'zod';
import type { scoringRuleSchema } from '../schemas/scoring-rule-schema';

export type ScoringRule = z.infer<typeof scoringRuleSchema>;
