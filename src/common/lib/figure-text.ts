import type { Fact } from '../types/ranking';
import { change, count, percent } from './number-text';

const FIGURE_TEXT: Record<Fact, (value: number) => string> = { passengersPerGate: count, growth: change, seatsFilled: percent, lastYear: change };

export const figureText = (fact: Fact, value: number) => FIGURE_TEXT[fact](value);
