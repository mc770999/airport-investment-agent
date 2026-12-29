export const questionSettings = { text: { maxCharacters: 4000 } } as const;
export const voiceSettings = { recording: { maxDurationMs: 60_000, sampleRateHz: 16_000 } } as const;
export const siteSettings = { home: { path: '/' }, chat: { path: '/chat' }, howItWorks: { path: '/how-it-works' } } as const;
export const fileSettings = {
  answer: { maxFiles: 5 },
  name: { maxCharacters: 80 },
  table: { maxColumns: 30, maxRows: 1000, maxCellCharacters: 1000 },
  report: { maxCharacters: 50_000 },
} as const;
