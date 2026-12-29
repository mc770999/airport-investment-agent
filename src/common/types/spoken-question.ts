import type { z } from 'zod';
import type { spokenQuestionSchema } from '../schemas/spoken-question-schema';

export type SpokenQuestion = z.infer<typeof spokenQuestionSchema>;
