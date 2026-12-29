import type { z } from 'zod';
import type { dataPeriodsSchema, methodSettingsSchema } from '../schemas/method-schema';

export type MethodSettings = z.infer<typeof methodSettingsSchema>;
export type DataPeriods = z.infer<typeof dataPeriodsSchema>;
