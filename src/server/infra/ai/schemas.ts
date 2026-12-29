import { z } from 'zod';
import { aiSetupSchema, modelIdSchema } from '@/common/schemas/ai-setup-schema';
import { apiKeySchema, providerSchema } from '@/common/schemas/api-key-schema';

export const getAiSetupSchema = { input: z.void(), output: aiSetupSchema };
export const saveApiKeySchema = { input: apiKeySchema, output: aiSetupSchema };
export const removeApiKeySchema = { input: z.object({ provider: providerSchema }), output: aiSetupSchema };
export const chooseModelSchema = { input: modelIdSchema, output: modelIdSchema };
