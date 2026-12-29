export const chatSettings = {
  answerStream: { updateEveryMs: 100 },
  pageEnd: { reachedWithinPx: 48 },
  voiceLines: { widthPx: 2.5, distancePx: 6, addEveryMs: 70, smoothShare: 0.45 },
  voiceTime: { updateEveryMs: 250 },
  copiedMark: { durationMs: 2000 },
} as const;
