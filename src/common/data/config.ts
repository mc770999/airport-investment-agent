export const questionSettings = { text: { maxCharacters: 4000 } } as const;
export const voiceSettings = { recording: { maxDurationMs: 60_000, sampleRateHz: 16_000 } } as const;
export const siteSettings = { home: { path: '/' }, chat: { path: '/chat' }, howItWorks: { path: '/how-it-works' } } as const;
