import { z } from 'zod';
import { voiceServiceSettings } from './config';

const isWav = (audio: Uint8Array) => new TextDecoder().decode(audio.subarray(0, 4)) === 'RIFF';

export const recordingInput = z.object({
  audio: z.instanceof(Uint8Array).refine((audio) => audio.length <= voiceServiceSettings.transcription.maxAudioBytes && isWav(audio)),
  address: z.string(),
  signal: z.custom<AbortSignal>(),
});
