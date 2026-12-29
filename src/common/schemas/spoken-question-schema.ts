import { z } from 'zod';

export const spokenQuestionSchema = z.object({ text: z.string() });
