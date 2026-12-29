export const visitorSettings = { cookie: { name: 'visitor-id', lifetimeSeconds: 60 * 60 * 24 * 365 } } as const;
export const storageSettings = { bucket: { name: 'agent-files' }, list: { maxEntries: 1000 }, download: { lifetimeSeconds: 60 } } as const;
export const trafficApiSettings = { request: { maxRows: 50_000, maxAttempts: 10, waitMs: 2000, timeoutMs: 25_000 } } as const;
