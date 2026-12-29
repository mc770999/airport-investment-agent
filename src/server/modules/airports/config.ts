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
    coverage: { warnBelowPercent: 50 },
  },
} as const;
