export const chatSettings = {
  answerStream: { updateEveryMs: 100 },
  pageEnd: { reachedWithinPx: 48 },
  voiceBars: { shownCount: 48, updateEveryMs: 80, minHeightPercent: 8 },
  copiedMark: { durationMs: 2000 },
} as const;
