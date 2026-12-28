import { z } from 'zod';
import { hideApiKeys } from '../data/ai-providers';
import { questionSettings } from '../data/config';

export const questionSchema = z.object({
  id: z.uuid(),
  question: z.object({ id: z.string().regex(/^[A-Za-z0-9]{1,32}$/), text: z.string().trim().min(1).max(questionSettings.text.maxCharacters).transform(hideApiKeys) }),
  signal: z.custom<AbortSignal>(),
});

export const answerSchema = z.instanceof(Response);

export type AskedQuestion = z.infer<typeof questionSchema>;
