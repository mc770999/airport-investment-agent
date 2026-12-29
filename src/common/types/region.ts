import type { z } from 'zod';
import type { regionSchema } from '../schemas/region-schema';

export type Region = z.infer<typeof regionSchema>;
