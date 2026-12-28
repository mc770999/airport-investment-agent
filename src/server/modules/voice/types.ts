import type { z } from 'zod';
import type { transcribeRecordingSchema } from './schemas';

export type TranscribeRecordingInput = z.infer<typeof transcribeRecordingSchema.input>;
