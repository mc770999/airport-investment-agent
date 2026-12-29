import 'server-only';
import { transcribe } from 'ai';
import { ApiKeyLimitError, ApiKeyNeededError, ApiKeyNotValidError, NoSpeechHeardError, TranscriptionFailedError, VoiceDailyLimitError, VoiceLimitError } from '@/common/errors/errors';
import type { SpokenQuestion } from '@/common/types/spoken-question';
import { chooseTranscription } from '@/server/infra/ai/ai-setup';
import { readApiKeys } from '@/server/infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '@/server/infra/ai/api-key-errors';
import { createTranscriptionModel } from '@/server/infra/ai/models';
import { voiceKey } from '@/server/infra/ai/voice-key';
import { ensureVisitorId } from '@/server/infra/visitor-cookie';
import { rememberUser } from '../conversations/public';
import { voiceServiceSettings } from './config';
import * as repository from './repository';
import type { TranscribeRecordingInput } from './types';
import { today, visitorCode } from './utils';

const { transcription, siteKey } = voiceServiceSettings;

async function countSiteKeyUse(address: string, secret: string) {
  const userId = await ensureVisitorId();
  await rememberUser(userId);
  const day = today();
  if (!(await repository.countUse({ day, visitor: visitorCode(address, day, secret), userId, maxUses: siteKey.maxUsesPerDay }))) throw new VoiceDailyLimitError();
}

export async function transcribeRecording({ audio, address, signal }: TranscribeRecordingInput): Promise<SpokenQuestion> {
  const chosen = await chooseTranscription(await readApiKeys());
  if (!chosen) throw new ApiKeyNeededError();
  const usesSiteKey = chosen.key === voiceKey;
  if (usesSiteKey) await countSiteKeyUse(address, chosen.key.apiKey);

  const { text } = await transcribe({
    model: createTranscriptionModel(chosen.key, chosen.modelId),
    audio,
    maxRetries: transcription.maxRetries,
    abortSignal: AbortSignal.any([signal, AbortSignal.timeout(transcription.timeoutMs)]),
  }).catch((cause) => {
    if (usesSiteKey) throw isLimitReached(cause) ? new VoiceLimitError({ cause }) : new TranscriptionFailedError({ cause });
    if (isKeyRefused(cause)) throw new ApiKeyNotValidError({ cause });
    if (isLimitReached(cause)) throw new ApiKeyLimitError({ cause });
    throw new TranscriptionFailedError({ cause });
  });
  if (!text.trim()) throw new NoSpeechHeardError();
  return { text: text.trim() };
}
