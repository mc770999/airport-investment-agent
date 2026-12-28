import { z } from 'zod';
import { AI_PROVIDERS } from '../data/ai-providers';

export const providerSchema = z.enum(AI_PROVIDERS.map(({ id }) => id));
export const apiKeySchema = z.object({ provider: providerSchema, apiKey: z.string().trim() });

export type ApiKey = z.infer<typeof apiKeySchema>;
