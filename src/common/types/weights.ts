import type { z } from 'zod';
import type { weightsSchema } from '../schemas/weights-schema';

export type Weights = z.infer<typeof weightsSchema>;
