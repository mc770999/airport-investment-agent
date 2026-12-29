import { useEffect, useState } from 'react';
import { voiceSettings } from '@/common/data/config';
import { chatSettings } from '../config';
import { recordingTime } from '../utils';

const { shownCount, updateEveryMs, minHeightPercent } = chatSettings.voiceBars;
const SILENCE = Array.from({ length: shownCount }, () => 0);

export function VoiceBars({ readLevel }: { readLevel: () => number }) {
  const [levels, setLevels] = useState(SILENCE);
  const [durationMs, setDurationMs] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const timer = setInterval(() => {
      setLevels((shown) => [...shown.slice(1), readLevel()]);
      setDurationMs(performance.now() - startedAt);
    }, updateEveryMs);
    return () => clearInterval(timer);
  }, [readLevel]);

  return (
    <div aria-hidden className="flex items-center gap-3">
      <div className="flex h-10 min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
        {levels.map((level, place) => <span key={place} className="min-w-0.5 flex-1 rounded-full bg-primary" style={{ height: `${Math.max(minHeightPercent, level * 100)}%` }} />)}
      </div>
      <span className="text-muted-foreground tabular-nums">{recordingTime(durationMs)} / {recordingTime(voiceSettings.recording.maxDurationMs)}</span>
    </div>
  );
}
