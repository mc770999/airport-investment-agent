import { useEffect, useState } from 'react';
import { voiceSettings } from '@/common/data/config';
import { chatSettings } from '../config';
import { recordingTime } from '../utils';

export function VoiceTime() {
  const [durationMs, setDurationMs] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const timer = setInterval(() => setDurationMs(performance.now() - startedAt), chatSettings.voiceTime.updateEveryMs);
    return () => clearInterval(timer);
  }, []);

  return <span aria-hidden className="text-muted-foreground tabular-nums">{recordingTime(durationMs)} / {recordingTime(voiceSettings.recording.maxDurationMs)}</span>;
}
