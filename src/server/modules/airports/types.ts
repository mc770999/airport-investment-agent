import type { AIRPORTS, FACTS } from './constants';
import type { airportTraffic } from './tables';

export type Airport = (typeof AIRPORTS)[number];
export type Fact = (typeof FACTS)[number];
export type Figures = Record<Fact, number>;
export type Weights = Figures;
export type TrafficMonth = typeof airportTraffic.$inferSelect;
export type YearTotal = { passengers: number; seats: number };
export type Candidate = Airport & { passengers: number; figures: Figures; points: Figures; score: number; scoreWithOurWeights: number; scoreWithMoreGates?: number };
