import { z } from 'zod';
import { AI_MODEL_IDS } from '../data/ai-providers';
import { providerSchema } from './api-key-schema';

export const modelIdSchema = z.enum(AI_MODEL_IDS);

/** `provider` is the one the user works with. It is first in `keys` and `modelGroups`; the others are secondary.
 * `voiceNote` says where a recording is sent. Without it the visitor cannot record. */
export const aiSetupSchema = z.object({
  provider: providerSchema,
  keys: z.array(z.object({ provider: providerSchema, name: z.string(), ready: z.boolean(), label: z.string(), note: z.string().nullable() })),
  modelGroups: z.array(z.object({ provider: z.string(), models: z.array(z.object({ id: modelIdSchema, name: z.string(), cost: z.string() })) })),
  modelId: modelIdSchema.optional(),
  voiceNote: z.string().optional(),
});
