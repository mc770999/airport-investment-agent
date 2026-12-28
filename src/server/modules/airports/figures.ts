import { airportSettings } from './config';
import { MEASURED_GATE_USE } from './measured-gates';
import type { AirportFigures, AirportTraffic, DemandFigures, SizeGroup } from './types';

const SMALLEST_SHARE: [SizeGroup, number][] = [['large', airportSettings.sizeGroup.largeFromShare], ['medium', airportSettings.sizeGroup.mediumFromShare], ['small', airportSettings.sizeGroup.smallFromShare], ['nonHub', 0]];
const YEARS = airportSettings.forecast.toYear - airportSettings.forecast.fromYear;

const percentChange = (from: number, to: number) => (to / from - 1) * 100;

export const hasFigures = ({ passengers, previousPassengers, seats, forecastStart, forecastEnd }: AirportTraffic) => Math.min(passengers, previousPassengers, seats, forecastStart, forecastEnd) > 0;

export function figuresOf({ code, name, city, region, passengers, previousPassengers, seats, forecastStart, forecastEnd }: AirportTraffic, allPassengers: number): AirportFigures {
  const share = passengers / allPassengers;
  return {
    code, name, city, region, passengers,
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
