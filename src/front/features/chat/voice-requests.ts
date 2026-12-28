import { voiceSettings } from '@/common/data/config';
import type { ActionResult } from '@/common/errors/action-result';
import { toWav } from '@/front/core/browser/wav';

export async function transcribeRecording(recording: Blob): Promise<ActionResult<{ text: string }>> {
  const body = await toWav(recording, voiceSettings.recording.sampleRateHz);
  return (await fetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body })).json();
}
