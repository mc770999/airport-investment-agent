import { z } from 'zod';
import { spokenQuestionSchema } from '@/common/schemas/spoken-question-schema';
import { voiceServiceSettings } from './config';

const isWav = (audio: Uint8Array) => new TextDecoder().decode(audio.subarray(0, 4)) === 'RIFF';

export const transcribeRecordingSchema = {
  input: z.object({
    audio: z.instanceof(Uint8Array).refine((audio) => audio.length <= voiceServiceSettings.transcription.maxAudioBytes && isWav(audio)),
    address: z.string(),
    signal: z.custom<AbortSignal>(),
  }),
  output: spokenQuestionSchema,
};
