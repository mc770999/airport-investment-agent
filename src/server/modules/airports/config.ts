export const airportSettings = {
  traffic: { comparedYears: 4, loadedYears: 5, rereadMonths: 2, minWithNewestMonthPercent: 90, rowsPerInsert: 5000 },
  trafficApi: { maxRows: 50_000, maxAttempts: 10, waitMs: 2000, requestTimeoutMs: 25_000 },
  score: {
    weightsPercent: { passengersPerGate: 40, growth: 25, seatsFilled: 20, lastYear: 15 },
    scales: { passengersPerGate: { from: 0, to: 200_000 }, growth: { from: 0, to: 10 }, seatsFilled: { from: 60, to: 85 }, lastYear: { from: -5, to: 10 } },
    closeBelowPoints: 5,
  },
  gateCheck: { fewGates: 5, extraGates: 2 },
} as const;
