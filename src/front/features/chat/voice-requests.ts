import { voiceSettings } from '@/common/data/config';
import type { ActionResult } from '@/common/errors/action-result';
import type { SpokenQuestion } from '@/common/types/spoken-question';
import { toWav } from '@/front/core/browser/wav';

export async function transcribeRecording(recording: Blob): Promise<ActionResult<SpokenQuestion>> {
  const body = await toWav(recording, voiceSettings.recording.sampleRateHz);
  return (await fetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body })).json();
}
