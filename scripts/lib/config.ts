export const loadSettings = {
  airports: { minReceivedAirports: 5000 },
  gates: { minReceivedGates: 5000, sameAirportWithinKm: 5, mapTimeoutSeconds: 60 },
  traffic: { loadedYears: 5, otherAirports: ['LAX', 'SNA', 'ANC', 'SFO'] },
  request: { maxAttempts: 10, waitMs: 2000, timeoutMs: 280_000 },
  database: { rowsPerInsert: 1000 },
} as const;
