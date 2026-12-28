import type { TemporaryLimit } from './types';

export const AIRPORT_TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';

export const DAYS_IN_YEAR = 365;

export const RUNWAY_CLOSURES: Record<string, TemporaryLimit> = { SFO: { from: '2026-03-30', until: '2026-09-29' } };
