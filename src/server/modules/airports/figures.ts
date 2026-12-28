import { MEASURED_GATE_USE } from './measured-gates';
import { FORECAST_YEARS } from './traffic-repository';
import type { AirportFigures, AirportTraffic, DemandFigures, SizeGroup } from './types';

const SMALLEST_SHARE: [SizeGroup, number][] = [['large', 0.01], ['medium', 0.0025], ['small', 0.0005], ['nonHub', 0]];
const YEARS = FORECAST_YEARS.to - FORECAST_YEARS.from;

const percentChange = (from: number, to: number) => (to / from - 1) * 100;

export const hasFigures = ({ passengers, previousPassengers, seats, forecastStart, forecastEnd }: AirportTraffic) => Math.min(passengers, previousPassengers, seats, forecastStart, forecastEnd) > 0;

export function figuresOf({ code, name, city, state, passengers, previousPassengers, seats, forecastStart, forecastEnd }: AirportTraffic, allPassengers: number): AirportFigures {
  const share = passengers / allPassengers;
  return {
    code, name, city, state, passengers,
    sizeGroup: SMALLEST_SHARE.find(([, smallest]) => share >= smallest)?.[0] ?? 'nonHub',
    addedPassengers: forecastEnd - forecastStart,
    growth: ((forecastEnd / forecastStart) ** (1 / YEARS) - 1) * 100,
    recentChange: percentChange(previousPassengers, passengers),
    seatsFilled: (passengers / seats) * 100,
    gateUse: MEASURED_GATE_USE[code],
  };
}

function middleOf(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  const half = sorted.length / 2;
  return (sorted[Math.ceil(half) - 1] + sorted[Math.floor(half)]) / 2;
}

export function normalFor(airport: AirportFigures, airports: AirportFigures[]): DemandFigures {
  const similar = airports.filter(({ sizeGroup }) => sizeGroup === airport.sizeGroup);
  const middle = (figure: keyof DemandFigures) => middleOf(similar.map((other) => other[figure]));
  return { growth: middle('growth'), recentChange: middle('recentChange'), seatsFilled: middle('seatsFilled') };
}
