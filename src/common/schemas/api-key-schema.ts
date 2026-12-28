import { z } from 'zod';
import { AI_PROVIDERS } from '../data/ai-providers';

export const apiKeySchema = z.object({ provider: z.enum(AI_PROVIDERS.map(({ id }) => id)), apiKey: z.string().trim() });

export type ApiKey = z.infer<typeof apiKeySchema>;
