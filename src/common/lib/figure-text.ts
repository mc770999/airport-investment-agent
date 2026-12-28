import type { FACTS } from '../data/scoring-facts';
import { change, count, percent } from './number-text';

type Fact = (typeof FACTS)[number];

const FIGURE_TEXT: Record<Fact, (value: number) => string> = { passengersPerGate: count, growth: change, seatsFilled: percent, lastYear: change };

export const figureText = (fact: Fact, value: number) => FIGURE_TEXT[fact](value);
