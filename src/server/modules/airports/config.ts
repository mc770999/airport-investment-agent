export const airportSettings = {
  names: { minCharacters: 2, maxCharacters: 60, minPartialMatchCharacters: 4, maxUnclearOptions: 6 },
  largeAirport: { minPassengers: 250_000 },
  sizeGroup: { largeFromShare: 0.01, mediumFromShare: 0.0025, smallFromShare: 0.0005 },
  forecast: { fromYear: 2025, toYear: 2035 },
  findAirports: { maxListedAirports: 50 },
  ranking: { maxNamedAirports: 10, maxShownAirports: 15, maxAskedMinPassengers: 100_000_000 },
  gates: { heavyUseFromShare: 0.7 },
  verdict: { closeCallBelowPoints: 0.1 },
  longHaul: { minMiles: 3000, marginMiles: 500, minAskedMiles: 1000, maxAskedMiles: 9000, maxNamedAirports: 5, maxShownRoutes: 6 },
  congestion: { highFromScore: 75, mediumFromScore: 25, closeBelowScore: 10, minTrackedFlights: 1000, maxNamedAirports: 6 },
  demandSwing: { lowShare: 0.2, highShare: 0.35 },
  unmetDemand: { minMonthlyFlights: 20, maxFilledShare: 0.95, manyFullFromPercent: 80, maxSearchedDemandPerSeat: 1.5, searchRounds: 40, maxShownRoutes: 10 },
} as const;
