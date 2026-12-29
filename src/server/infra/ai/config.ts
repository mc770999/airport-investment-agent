export const aiSettings = {
  keyCheck: { timeoutMs: 15_000, maxOutputTokens: 16, maxRetries: 0 },
  google: { apiUrl: 'https://generativelanguage.googleapis.com/v1beta' },
  openRouter: { apiUrl: 'https://openrouter.ai/api/v1', maxModelsPerRequest: 3 },
  apiKeyCookie: { namePrefix: 'api-key-', lifetimeSeconds: 60 * 60 * 24 * 30 },
  modelCookie: { name: 'ai-model', lifetimeSeconds: 60 * 60 * 24 * 30 },
} as const;
