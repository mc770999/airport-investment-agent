import { FACTS } from '@/common/data/scoring-facts';
import { congestionMeasureSchema } from '@/common/schemas/congestion-schema';
import { figureText } from '@/common/lib/figure-text';
import { percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { CongestionAirport, CongestionMeasure, CongestionVerdict, CongestionWeights, MeasureValue, RememberedCongestionWeights } from '@/common/types/congestion';
import type { FlightChoice, LongFlightCount, LongFlightRules, LongFlightSettings } from '@/common/types/long-flight';
import type { Weights } from '@/common/types/weights';
import type { Airport, Candidate, Figures, YearTotal } from '@/common/types/ranking';
import type { ScoringRule } from '@/common/types/scoring-rule';
import { airportSettings } from './config';
import type { CongestionRow, LongFlightRoute, SetCongestionWeightsInput, TrafficMonth } from './types';

const { weightsPercent, scales } = airportSettings.score;
export const MONTHS_IN_YEAR = 12;

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mapKeys = <Key extends string>(keys: readonly Key[], valueOf: (key: Key) => number) => Object.fromEntries(keys.map((key) => [key, valueOf(key)])) as Record<Key, number>;
const monthNumber = (month: string) => Number(month.slice(0, 4)) * MONTHS_IN_YEAR + Number(month.slice(5, 7));
const percentChange = (from: number, to: number, years = 1) => ((to / from) ** (1 / years) - 1) * 100;

export const ourWeights = (): Weights => ({ ...weightsPercent });

export const isOurWeights = (weights: Weights) => FACTS.every((fact) => weights[fact] === weightsPercent[fact]);

export function shareWeights<Key extends string>(keys: readonly Key[], ours: Record<Key, number>, asked: Partial<Record<Key, number>>) {
  const others = keys.filter((key) => asked[key] === undefined);
  const left = Math.max(0, 100 - sum(keys.map((key) => asked[key] ?? 0)));
  const ourTotal = sum(others.map((key) => ours[key]));
  return mapKeys(keys, (key) => asked[key] ?? (left * ours[key]) / ourTotal);
}

export const chooseWeights = (asked: Partial<Weights>): Weights => shareWeights(FACTS, weightsPercent, asked);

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

const pointsOn = <Key extends string>(keys: readonly Key[], values: Record<Key, number>, onScales: Record<Key, { from: number; to: number }>, weights: Record<Key, number>) =>
  mapKeys(keys, (key) => {
    const { from, to } = onScales[key];
    return Math.min(1, Math.max(0, (values[key] - from) / (to - from))) * weights[key];
  });

const pointsFor = (figures: Figures, weights: Weights) => pointsOn(FACTS, figures, scales, weights);

const scoreOf = (points: Record<string, number>) => Math.round(sum(Object.values(points)));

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

export function longFlightSettings(): LongFlightSettings {
  const { defaultMiles, defaultFlights, minMiles, maxMiles } = airportSettings.longFlight.rules;
  return { ourRules: { minMiles: defaultMiles, flights: defaultFlights }, minMiles, maxMiles, milesPerHour: airportSettings.longFlight.time.milesPerHour };
}

export const isSameRules = (rules: LongFlightRules, others: LongFlightRules) => rules.minMiles === others.minMiles && rules.flights === others.flights;

export const flightsOfType = (routes: LongFlightRoute[], choice: FlightChoice) =>
  routes.filter(({ flightType }) => flightType !== 'without_seats' && (choice === 'all' || flightType === choice));

const longRoutes = (routes: LongFlightRoute[], { flights, minMiles }: LongFlightRules) => flightsOfType(routes, flights).filter(({ miles }) => miles >= minMiles);

export function countLongFlights(routes: LongFlightRoute[], rules: LongFlightRules): LongFlightCount {
  const total = sum(flightsOfType(routes, rules.flights).map(({ flights }) => flights));
  const long = sum(longRoutes(routes, rules).map(({ flights }) => flights));
  return { flights: rules.flights, total, long, percent: total > 0 ? (long / total) * 100 : undefined };
}

export const longFlightDestinations = (routes: LongFlightRoute[], rules: LongFlightRules) =>
  [...Map.groupBy(longRoutes(routes, rules), ({ destinationCode }) => destinationCode)]
    .map(([code, toOne]) => ({ code, miles: Math.max(...toOne.map(({ miles }) => miles)), flights: sum(toOne.map(({ flights }) => flights)) }))
    .sort((a, b) => b.flights - a.flights || a.code.localeCompare(b.code));

const measuredAs = (amount: number | null, per: number | null, scale = 1): MeasureValue =>
  amount === null || !per ? { status: 'notMeasured' } : { status: 'measured', amount, per, value: (amount / per) * scale };

function takeoffsPerRunway({ takeoffs, runwayLengths }: CongestionRow): MeasureValue {
  const usable = (runwayLengths ?? []).filter((feet) => feet >= airportSettings.congestion.runway.minLengthFeet).length;
  return takeoffs === 0 || usable === 0 ? { status: 'noData' } : { status: 'measured', amount: takeoffs, per: usable, value: takeoffs / usable };
}

const congestionMeasures: Record<CongestionMeasure, (row: CongestionRow) => MeasureValue> = {
  lateFlights: (row) => measuredAs(row.lateDepartures, row.measuredDepartures, 100),
  waiting: (row) => measuredAs(row.waitingMinutes, row.measuredDepartures),
  airTrafficDelay: (row) => measuredAs(row.airTrafficDelayMinutes, row.arrivals),
  takeoffsPerRunway,
};

export const measureCongestion = (row: CongestionRow, measure: CongestionMeasure) => congestionMeasures[measure](row);

export function moreCongested(first: MeasureValue, second: MeasureValue): CongestionVerdict {
  if (first.status !== 'measured' || second.status !== 'measured') return 'unknown';
  const [a, b] = [first.amount * second.per, second.amount * first.per];
  const larger = Math.max(Math.abs(a), Math.abs(b));
  if (larger === 0 || Math.abs(a - b) * 100 < airportSettings.congestion.comparison.sameBelowPercent * larger) return 'same';
  return a > b ? 'first' : 'second';
}

export const chooseCongestionWeights = ({ weightsChosenByAi = false, ...asked }: SetCongestionWeightsInput): RememberedCongestionWeights =>
  ({ weights: shareWeights(congestionMeasureSchema.options, airportSettings.congestion.score.weightsPercent, asked), chosenByAi: weightsChosenByAi });

export function weightsForCompared(compared: CongestionMeasure[], ourWeights: CongestionWeights, remembered?: RememberedCongestionWeights) {
  const total = sum(compared.map((measure) => remembered?.weights[measure] ?? 0));
  if (!remembered || total === 0) return { weights: ourWeights, chosenByAi: false, zeroWeightsReplaced: remembered !== undefined };
  const weights: CongestionWeights = mapKeys(compared, (measure) => (remembered.weights[measure] * 100) / total);
  return { weights, chosenByAi: remembered.chosenByAi, zeroWeightsReplaced: false };
}

export const isSameWeights = (compared: CongestionMeasure[], weights: CongestionWeights, others: CongestionWeights) =>
  compared.every((measure) => Math.abs(weights[measure] - others[measure]) < 1e-9);

export function scoreCongestion(values: [CongestionMeasure, MeasureValue][], weights: CongestionWeights, ourWeights: CongestionWeights) {
  const measured = values.flatMap(([measure, found]) => (found.status === 'measured' ? [[measure, found.value] as const] : []));
  if (measured.length < values.length) return undefined;
  const figures = Object.fromEntries(measured) as CongestionWeights;
  const keys = measured.map(([measure]) => measure);
  const { scales: onScales } = airportSettings.congestion.score;
  const points = pointsOn(keys, figures, onScales, weights);
  return { points, score: scoreOf(points), scoreWithOurWeights: scoreOf(pointsOn(keys, figures, onScales, ourWeights)) };
}

export function higherScore(first: number | undefined, second: number | undefined): CongestionVerdict {
  if (first === undefined || second === undefined) return 'unknown';
  if (Math.abs(first - second) < airportSettings.congestion.score.closeBelowPoints) return 'same';
  return first > second ? 'first' : 'second';
}

export function congestionAirport(airport: Pick<CongestionAirport, 'code' | 'city'>, { measuredDepartures, passengerTakeoffs, monthsWithDelayData }: CongestionRow): CongestionAirport {
  const covered = measuredDepartures === null || passengerTakeoffs === 0 ? undefined : Math.min(100, (measuredDepartures / passengerTakeoffs) * 100);
  const isCoverageLow = covered !== undefined && covered < airportSettings.congestion.coverage.warnBelowPercent;
  return {
    ...airport, monthsWithDelayData, hasMissingMonths: monthsWithDelayData < MONTHS_IN_YEAR, isCoverageLow,
    coveragePercent: covered === undefined ? undefined : (isCoverageLow ? Math.floor : Math.round)(covered),
  };
}
