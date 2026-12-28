import { FACTS } from '@/common/data/scoring-facts';
import { figureText } from '@/common/lib/figure-text';
import { percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { Weights } from '@/common/schemas/weights-schema';
import type { Airport, Candidate, Fact, Figures, YearTotal } from '@/common/schemas/ranking-schema';
import type { ScoringRule } from '@/common/schemas/scoring-rule-schema';
import { airportSettings } from './config';
import type { TrafficMonth } from './types';

const { weightsPercent, scales } = airportSettings.score;
const MONTHS_IN_YEAR = 12;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mapFacts = (valueOf: (fact: Fact) => number) => Object.fromEntries(FACTS.map((fact) => [fact, valueOf(fact)])) as Figures;
const monthNumber = (month: string) => Number(month.slice(0, 4)) * MONTHS_IN_YEAR + Number(month.slice(5, 7));
const percentChange = (from: number, to: number, years = 1) => ((to / from) ** (1 / years) - 1) * 100;

export const ourWeights = (): Weights => ({ ...weightsPercent });

export const isOurWeights = (weights: Weights) => FACTS.every((fact) => weights[fact] === weightsPercent[fact]);

export function chooseWeights(asked: Partial<Weights>): Weights {
  const others = FACTS.filter((fact) => asked[fact] === undefined);
  const left = Math.max(0, 100 - sum(FACTS.map((fact) => asked[fact] ?? 0)));
  const ourTotal = sum(others.map((fact) => weightsPercent[fact]));
  return mapFacts((fact) => asked[fact] ?? (left * weightsPercent[fact]) / ourTotal);
}

export function yearTotals(months: TrafficMonth[], newest: string, years: number): YearTotal[] | undefined {
  if (months.length !== years * MONTHS_IN_YEAR) return undefined;
  const totals = Array.from({ length: years }, () => ({ passengers: 0, seats: 0 }));
  for (const { month, passengers, seats } of months) {
    const year = totals[years - 1 - Math.floor((monthNumber(newest) - monthNumber(month)) / MONTHS_IN_YEAR)];
    year.passengers += passengers;
    year.seats += seats;
  }
  return totals.every(({ passengers, seats }) => passengers > 0 && seats > 0) ? totals : undefined;
}

const measure = (years: YearTotal[], gates: number): Figures => {
  const [before, now] = years.slice(-2);
  return {
    passengersPerGate: now.passengers / gates,
    growth: percentChange(years[0].passengers, now.passengers, years.length - 1),
    seatsFilled: (now.passengers / now.seats) * 100,
    lastYear: percentChange(before.passengers, now.passengers),
  };
};

const pointsFor = (figures: Figures, weights: Weights) =>
  mapFacts((fact) => {
    const { from, to } = scales[fact];
    return Math.min(1, Math.max(0, (figures[fact] - from) / (to - from))) * weights[fact];
  });

const scoreOf = (points: Figures) => Math.round(sum(Object.values(points)));

export function scoreCandidate(airport: Airport, years: YearTotal[], weights: Weights): Candidate {
  const { fewGates, extraGates } = airportSettings.gateCheck;
  const figures = measure(years, airport.gates);
  const points = pointsFor(figures, weights);
  const [yearBefore, thisYear] = years.slice(-2);
  return {
    ...airport, figures, points, traffic: { firstYear: years[0], yearBefore, thisYear }, score: scoreOf(points),
    scoreWithOurWeights: scoreOf(pointsFor(figures, weightsPercent)),
    scoreWithMoreGates: airport.gates <= fewGates ? scoreOf(pointsFor(measure(years, airport.gates + extraGates), weights)) : undefined,
  };
}

export const scoringRules = (weights: Weights = weightsPercent): ScoringRule[] =>
  FACTS.map((fact) => ({ ...messages.tools.facts[fact], weight: percent(weights[fact]), noPoints: figureText(fact, scales[fact].from), allPoints: figureText(fact, scales[fact].to) }));

export function monthsBefore(month: string, count: number) {
  const date = new Date(month);
  date.setUTCMonth(date.getUTCMonth() - count);
  return date.toISOString().slice(0, 10);
}

export function withoutNewestMonth(codes: string[], rows: TrafficMonth[]) {
  const newestMonth = rows.map(({ month }) => month).sort().at(-1);
  const onTime = new Set(rows.filter(({ month }) => month === newestMonth).map(({ airportCode }) => airportCode));
  const late = codes.filter((code) => !onTime.has(code));
  return { newestMonth, late, latePercent: (late.length / codes.length) * 100 };
}
