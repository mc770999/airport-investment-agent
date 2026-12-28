export const loadSettings = {
  retry: { maxAttempts: 4, waitStepMs: 3000 },
  download: { partBytes: 2_000_000, parallelParts: 6, requestTimeoutMs: 120_000 },
  transtats: { requestTimeoutMs: 280_000 },
  airports: { minReceivedAirports: 5000 },
  faaAirports: { pageRows: 1000, requestTimeoutMs: 30_000, sameCodeWithinKm: 15, samePlaceWithinKm: 2 },
  traffic: { firstYear: 2019, maxRowsPerYear: 50_000, requestTimeoutMs: 200_000, minReceivedRows: 70_000 },
  routes: { minReceivedRows: 100_000 },
  forecasts: { firstYear: 2019, requestTimeoutMs: 200_000, minReceivedRows: 50_000, maxLoggedMissingAirports: 8 },
  delays: { loadedMonths: 12, minMonthlyFlights: 400_000 },
  onTime: { quietTaxiShare: 0.1 },
  database: { rowsPerInsert: 5000, maxConnections: 1, maxPipelinedQueries: 1 },
} as const;
