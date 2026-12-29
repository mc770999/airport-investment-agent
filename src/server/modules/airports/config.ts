export const airportSettings = {
  traffic: { comparedYears: 4 },
  score: {
    weightsPercent: { passengersPerGate: 40, growth: 25, seatsFilled: 20, lastYear: 15 },
    scales: { passengersPerGate: { from: 0, to: 200_000 }, growth: { from: 0, to: 10 }, seatsFilled: { from: 60, to: 85 }, lastYear: { from: -5, to: 10 } },
    closeBelowPoints: 5,
  },
  gateCheck: { fewGates: 5, extraGates: 2 },
  longFlight: {
    rules: { defaultMiles: 3000, defaultFlights: 'passenger', minMiles: 500, maxMiles: 9000 },
    time: { milesPerHour: 500 },
    notes: { comparedMiles: 2500, namedDestinations: 5 },
  },
  congestion: {
    runway: { minLengthFeet: 5000 },
    comparison: { sameBelowPercent: 10 },
    score: {
      weightsPercent: { lateFlights: 25, waiting: 25, airTrafficDelay: 25, takeoffsPerRunway: 25 },
      scales: { lateFlights: { from: 15, to: 30 }, waiting: { from: 4, to: 14 }, airTrafficDelay: { from: 0, to: 8 }, takeoffsPerRunway: { from: 0, to: 100_000 } },
      closeBelowPoints: 5,
    },
    coverage: { warnBelowPercent: 50 },
  },
} as const;
