export const voiceServiceSettings = {
  transcription: { maxAudioBytes: 2_500_000, timeoutMs: 30_000, maxRetries: 1 },
  siteKey: { maxUsesPerDay: 20 },
} as const;
