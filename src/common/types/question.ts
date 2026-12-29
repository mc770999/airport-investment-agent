import type { z } from 'zod';
import type { questionSchema } from '../schemas/question-schema';

export type AskedQuestion = z.infer<typeof questionSchema>;
