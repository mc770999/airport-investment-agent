import { airportSettings } from './config';
import type { Congestion, CongestionLevel, DelayFigures } from './types';

const MEASURES = ['extraTaxi', 'lateShare', 'airTrafficDelay'] as const;

const levelOf = (score: number): CongestionLevel => (score >= airportSettings.congestion.highFromScore ? 'high' : score >= airportSettings.congestion.mediumFromScore ? 'medium' : 'low');

export function measureCongestion(airport: DelayFigures, compared: DelayFigures[]): Congestion | undefined {
  const others = compared.filter(({ code }) => code !== airport.code);
  if (others.length === 0) return undefined;
  const placeIn = (measure: (typeof MEASURES)[number]) => (others.filter((other) => other[measure] < airport[measure]).length / others.length) * 100;
  const places = { extraTaxi: placeIn('extraTaxi'), lateShare: placeIn('lateShare'), airTrafficDelay: placeIn('airTrafficDelay') };
  const score = Math.round(MEASURES.reduce((sum, measure) => sum + places[measure], 0) / MEASURES.length);
  return { ...airport, places, score, level: levelOf(score) };
}
