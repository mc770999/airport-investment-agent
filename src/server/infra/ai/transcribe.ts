import 'server-only';
import { transcribe } from 'ai';
import { z } from 'zod';
import { ApiKeyLimitError, ApiKeyNeededError, ApiKeyNotValidError, NoSpeechHeardError, TranscriptionFailedError, VoiceLimitError } from '@/common/errors/errors';
import { runAction } from '../run-action';
import { chooseTranscription } from './ai-setup';
import { readApiKeys } from './api-key-cookie';
import { isKeyRefused, isLimitReached } from './api-key-errors';
import { aiSettings } from './config';
import { createTranscriptionModel } from './models';
import { voiceKey } from './voice-key';

const isWav = (audio: Uint8Array) => new TextDecoder().decode(audio.subarray(0, 4)) === 'RIFF';

const recordingInput = z.object({
  audio: z.instanceof(Uint8Array).refine((audio) => audio.length <= aiSettings.transcription.maxAudioBytes && isWav(audio)),
  signal: z.custom<AbortSignal>(),
});

async function hear({ audio, signal }: z.infer<typeof recordingInput>) {
  const chosen = await chooseTranscription(await readApiKeys());
  if (!chosen) throw new ApiKeyNeededError();

  try {
    const { text } = await transcribe({
      model: createTranscriptionModel(chosen.key, chosen.modelId),
      audio,
      maxRetries: aiSettings.transcription.maxRetries,
      abortSignal: AbortSignal.any([signal, AbortSignal.timeout(aiSettings.transcription.timeoutMs)]),
    });
    return text.trim();
  } catch (cause) {
    if (chosen.key === voiceKey) throw isLimitReached(cause) ? new VoiceLimitError({ cause }) : new TranscriptionFailedError({ cause });
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new TranscriptionFailedError({ cause });
  }
}

export const transcribeRecording = runAction('transcribeRecording', recordingInput, async (recording) => {
  const text = await hear(recording);
  if (!text) throw new NoSpeechHeardError();
  return { text };
});
