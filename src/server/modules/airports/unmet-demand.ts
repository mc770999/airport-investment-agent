import { airportSettings } from './config';
import type { RouteMonthFigures, UnmetRange, UnmetRoute } from './types';

const density = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

function shareBelow(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = density(z) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}

function filledShare(demand: number, swing: number) {
  const spread = swing * demand;
  const z = (1 - demand) / spread;
  return demand - spread * (density(z) - z * (1 - shareBelow(z)));
}

export function turnedAwayPerSeat(filled: number, swing: number) {
  const counted = Math.min(filled, airportSettings.unmetDemand.maxFilledShare);
  let low = counted;
  let high: number = airportSettings.unmetDemand.maxSearchedDemandPerSeat;
  for (let round = 0; round < airportSettings.unmetDemand.searchRounds; round++) {
    const middle = (low + high) / 2;
    if (filledShare(middle, swing) < counted) low = middle;
    else high = middle;
  }
  return Math.max((low + high) / 2 - counted, 0);
}

const add = (a: UnmetRange, b: UnmetRange): UnmetRange => ({ low: a.low + b.low, high: a.high + b.high });

export const sumRanges = (ranges: UnmetRange[]) => ranges.reduce(add, { low: 0, high: 0 });

export function estimateRoutes(months: RouteMonthFigures[]): UnmetRoute[] {
  const routes = new Map<string, UnmetRoute>();

  for (const { code, city, passengers, seats, departures } of months) {
    if (departures < airportSettings.unmetDemand.minMonthlyFlights || seats === 0) continue;
    const filled = passengers / seats;
    const turnedAway = { low: turnedAwayPerSeat(filled, airportSettings.demandSwing.lowShare) * seats, high: turnedAwayPerSeat(filled, airportSettings.demandSwing.highShare) * seats };
    const route = routes.get(code) ?? { code, city, passengers: 0, seats: 0, departures: 0, turnedAway: { low: 0, high: 0 } };
    routes.set(code, { ...route, passengers: route.passengers + passengers, seats: route.seats + seats, departures: route.departures + departures, turnedAway: add(route.turnedAway, turnedAway) });
  }
  return [...routes.values()].sort((a, b) => b.turnedAway.high - a.turnedAway.high);
}
