import { z } from 'zod';
import { aiSetupSchema, modelIdSchema } from '@/common/schemas/ai-setup-schema';
import { apiKeySchema, providerSchema } from '@/common/schemas/api-key-schema';

export const getAiSetupSchema = { input: z.void(), output: aiSetupSchema };
export const saveApiKeySchema = { input: apiKeySchema, output: aiSetupSchema };
export const removeApiKeySchema = { input: z.object({ provider: providerSchema }), output: aiSetupSchema };
export const chooseModelSchema = { input: modelIdSchema, output: modelIdSchema };

export const openRouterErrorSchema = z.object({
  error: z.object({
    metadata: z.object({
      is_byok: z.boolean().nullish(),
      limit_source: z.string().nullish(),
      provider_code: z.union([z.string(), z.number()]).nullish(),
      error_type: z.string().nullish(),
    }),
  }),
});
