export const loadSettings = {
  airports: { minReceivedAirports: 5000 },
  gates: { minReceivedGates: 5000, sameAirportWithinKm: 5, mapTimeoutSeconds: 60 },
  traffic: { loadedYears: 5, minWithNewestMonthPercent: 90 },
  delays: { loadedMonths: 12, quietGateToTakeoffPercentile: 10, searchedMonths: 12, parallelDownloads: 4, minReceivedFlightsPerMonth: 400_000 },
  runways: { sameAirportWithinKm: 3, airportsPerRequest: 1000, rateLimitWaitMs: 60_000 },
  request: { maxAttempts: 10, waitMs: 2000, timeoutMs: 280_000 },
  database: { rowsPerInsert: 5000 },
} as const;
