export const aiSettings = {
  keyCheck: { timeoutMs: 15_000, maxOutputTokens: 16, maxRetries: 0 },
  transcription: { maxAudioBytes: 2_500_000, timeoutMs: 30_000, maxRetries: 1 },
  apiKeyCookie: { namePrefix: 'api-key-', lifetimeSeconds: 60 * 60 * 24 * 30 },
  modelCookie: { name: 'ai-model', lifetimeSeconds: 60 * 60 * 24 * 30 },
} as const;
