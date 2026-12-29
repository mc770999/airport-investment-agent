import { loadSettings } from './config.ts';
import type { RouteMonth } from './route-file.ts';

const MEASURES = ['flights', 'passengers', 'seats'] as const;

export type AirportMonth = { airportCode: string; month: string } & Record<(typeof MEASURES)[number], number>;
export type Difference = { airportCode: string; month: string; measure: (typeof MEASURES)[number]; api: number; file: number; percent: number };

const keyOf = ({ airportCode, month }: { airportCode: string; month: string }) => `${airportCode} ${month}`;

export function compareTraffic(routes: RouteMonth[], airportMonths: AirportMonth[]) {
  const newestApiMonth = airportMonths.reduce((newest, { month }) => (month > newest ? month : newest), '');
  const kept = routes.filter(({ month }) => month <= newestApiMonth);
  const fromFile = new Map<string, AirportMonth>();
  for (const route of kept) {
    const total = fromFile.get(keyOf(route)) ?? { airportCode: route.airportCode, month: route.month, flights: 0, passengers: 0, seats: 0 };
    for (const measure of MEASURES) total[measure] += route[measure];
    fromFile.set(keyOf(route), total);
  }

  const inApi = new Set(airportMonths.map(keyOf));
  const missing = [...airportMonths.filter((month) => !fromFile.has(keyOf(month))).map((month) => `${keyOf(month)} is not in the route file`), ...[...fromFile.keys()].filter((key) => !inApi.has(key)).map((key) => `${key} is not in the airport API`)];
  const differences = airportMonths.flatMap((api): Difference[] => {
    const file = fromFile.get(keyOf(api));
    if (!file) return [];
    return MEASURES.filter((measure) => file[measure] !== api[measure]).map((measure) => ({
      airportCode: api.airportCode, month: api.month, measure, api: api[measure], file: file[measure], percent: api[measure] === 0 ? 100 : (Math.abs(file[measure] - api[measure]) / api[measure]) * 100,
    }));
  });
  return { kept, newestApiMonth, missing, differences, compared: airportMonths.length };
}

export function findTooLargeDifferences(differences: Difference[], newestApiMonth: string) {
  const { maxOlderMonthDifferencePercent, maxNewestMonthDifferencePercent } = loadSettings.routes;
  return differences.filter(({ month, percent }) => percent > (month === newestApiMonth ? maxNewestMonthDifferencePercent : maxOlderMonthDifferencePercent));
}

export const describeDifferences = (differences: Difference[]) =>
  differences.map(({ airportCode, month, measure, percent }) => `${airportCode} ${month} ${measure} differs by ${percent.toFixed(2)}%`).join(', ');
