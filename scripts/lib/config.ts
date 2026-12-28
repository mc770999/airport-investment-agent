export const routeSettings = {
  traffic: { loadedYears: 5, otherAirports: ['LAX', 'SNA', 'ANC', 'SFO'] },
  request: { maxAttempts: 10, waitMs: 2000, timeoutMs: 280_000 },
  database: { rowsPerInsert: 5000 },
} as const;
