export const silenceSettings = {
  check: { everyMs: 80 },
  afterSpeech: { stopsAfterMs: 2000 },
  noSpeech: { stopsAfterMs: 8000 },
  voice: { minLevel: 0.2, aboveNoiseShare: 0.35 },
} as const;
export const screenSettings = { mobile: { belowWidthPx: 768 } } as const;
