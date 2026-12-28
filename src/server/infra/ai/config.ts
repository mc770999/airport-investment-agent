export const aiSettings = {
  keyCheck: { timeoutMs: 15_000, maxOutputTokens: 16, maxRetries: 0 },
  apiKeyCookie: { lifetimeSeconds: 60 * 60 * 24 * 30 },
  modelCookie: { lifetimeSeconds: 60 * 60 * 24 * 30 },
} as const;
