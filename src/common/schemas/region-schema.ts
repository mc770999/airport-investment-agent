import { z } from 'zod';

export const regionSchema = z.object({ name: z.string(), states: z.array(z.string()) });
