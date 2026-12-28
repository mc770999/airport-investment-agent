import type { z } from 'zod';
import type { aiSetupSchema } from '../schemas/ai-setup-schema';

export type AiSetup = z.infer<typeof aiSetupSchema>;
