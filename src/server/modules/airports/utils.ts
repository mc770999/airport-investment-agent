import { FACTS } from '@/common/data/scoring-facts';
import { congestionMeasureSchema } from '@/common/schemas/congestion-schema';
import { delayMeasureSchema } from '@/common/schemas/unmet-demand-schema';
import { figureText } from '@/common/lib/figure-text';
import { fillText } from '@/common/lib/fill-text';
import { decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { CongestionAirport, CongestionMeasure, CongestionVerdict, CongestionWeights, MeasureValue, RememberedCongestionWeights } from '@/common/types/congestion';
import type { FlightChoice, LongFlightCount, LongFlightRules, LongFlightSettings } from '@/common/types/long-flight';
import type { MethodSettings } from '@/common/types/method';
import type { Weights } from '@/common/types/weights';
import type { ComparedTo, DelayClue, EstimatedRoute, LargeRoute, NearbyAirport, VeryFullSettings } from '@/common/types/unmet-demand';
import type { Airport, Candidate, Figures, YearTotal } from '@/common/types/ranking';
import type { ScoringRule } from '@/common/types/scoring-rule';
import { airportSettings } from './config';
import { RUNWAY_CLOSURES } from './constants';
import type { AirportPlace, AirportTotal, CongestionRow, FillLevel, LongFlightRoute, RouteMonth, SetCongestionWeightsInput, TrafficMonth } from './types';

const { weightsPercent, scales } = airportSettings.score;
export const MONTHS_IN_YEAR = 12;

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mapKeys = <Key extends string>(keys: readonly Key[], valueOf: (key: Key) => number) => Object.fromEntries(keys.map((key) => [key, valueOf(key)])) as Record<Key, number>;
const toMonthNumber = (month: string) => Number(month.slice(0, 4)) * MONTHS_IN_YEAR + Number(month.slice(5, 7));
const calculatePercentChange = (from: number, to: number, years = 1) => ((to / from) ** (1 / years) - 1) * 100;

export const getOurWeights = (): Weights => ({ ...weightsPercent });

export const isOurWeights = (weights: Weights) => FACTS.every((fact) => weights[fact] === weightsPercent[fact]);

export function shareWeights<Key extends string>(keys: readonly Key[], ours: Record<Key, number>, asked: Partial<Record<Key, number>>) {
  const others = keys.filter((key) => asked[key] === undefined);
  const left = Math.max(0, 100 - sum(keys.map((key) => asked[key] ?? 0)));
  const ourTotal = sum(others.map((key) => ours[key]));
  return mapKeys(keys, (key) => asked[key] ?? (left * ours[key]) / ourTotal);
}

export const chooseWeights = (asked: Partial<Weights>): Weights => shareWeights(FACTS, weightsPercent, asked);

export function sumTrafficByYear(months: TrafficMonth[], newest: string, years: number): YearTotal[] | undefined {
  if (months.length !== years * MONTHS_IN_YEAR) return undefined;
  const totals = Array.from({ length: years }, () => ({ passengers: 0, seats: 0 }));
  for (const { month, passengers, seats } of months) {
    const year = totals[years - 1 - Math.floor((toMonthNumber(newest) - toMonthNumber(month)) / MONTHS_IN_YEAR)];
    year.passengers += passengers;
    year.seats += seats;
  }
  return totals.every(({ passengers, seats }) => passengers > 0 && seats > 0) ? totals : undefined;
}

const measureCandidate = (years: YearTotal[], gates: number): Figures => {
  const [before, now] = years.slice(-2);
  return {
    passengersPerGate: now.passengers / gates,
    growth: calculatePercentChange(years[0].passengers, now.passengers, years.length - 1),
    seatsFilled: (now.passengers / now.seats) * 100,
    lastYear: calculatePercentChange(before.passengers, now.passengers),
  };
};

const calculatePoints = <Key extends string>(keys: readonly Key[], values: Record<Key, number>, onScales: Record<Key, { from: number; to: number }>, weights: Record<Key, number>) =>
  mapKeys(keys, (key) => {
    const { from, to } = onScales[key];
    return Math.min(1, Math.max(0, (values[key] - from) / (to - from))) * weights[key];
  });

const calculateCandidatePoints = (figures: Figures, weights: Weights) => calculatePoints(FACTS, figures, scales, weights);

const calculateScore = (points: Record<string, number>) => Math.round(sum(Object.values(points)));

export function scoreCandidate(airport: Airport, years: YearTotal[], weights: Weights): Candidate {
  const { fewGates, extraGates } = airportSettings.gateCheck;
  const figures = measureCandidate(years, airport.gates);
  const points = calculateCandidatePoints(figures, weights);
  const [yearBefore, thisYear] = years.slice(-2);
  return {
    ...airport, figures, points, traffic: { firstYear: years[0], yearBefore, thisYear }, score: calculateScore(points),
    scoreWithOurWeights: calculateScore(calculateCandidatePoints(figures, weightsPercent)),
    scoreWithMoreGates: airport.gates <= fewGates ? calculateScore(calculateCandidatePoints(measureCandidate(years, airport.gates + extraGates), weights)) : undefined,
  };
}

export const listScoringRules = (weights: Weights = weightsPercent): ScoringRule[] =>
  FACTS.map((fact) => ({ ...messages.tools.facts[fact], weight: percent(weights[fact]), noPoints: figureText(fact, scales[fact].from), allPoints: figureText(fact, scales[fact].to) }));

export function subtractMonths(month: string, count: number) {
  const date = new Date(month);
  date.setUTCMonth(date.getUTCMonth() - count);
  return date.toISOString().slice(0, 10);
}

export function findAirportsWithoutNewestMonth(codes: string[], rows: TrafficMonth[]) {
  const newestMonth = rows.map(({ month }) => month).sort().at(-1);
  const onTime = new Set(rows.filter(({ month }) => month === newestMonth).map(({ airportCode }) => airportCode));
  const late = codes.filter((code) => !onTime.has(code));
  return { newestMonth, late, latePercent: (late.length / codes.length) * 100 };
}

export function buildLongFlightSettings(): LongFlightSettings {
  const { defaultMiles, defaultFlights, minMiles, maxMiles } = airportSettings.longFlight.rules;
  return { ourRules: { minMiles: defaultMiles, flights: defaultFlights }, minMiles, maxMiles, milesPerHour: airportSettings.longFlight.time.milesPerHour };
}

export const isSameRules = (rules: LongFlightRules, others: LongFlightRules) => rules.minMiles === others.minMiles && rules.flights === others.flights;

export const filterByFlightType = (routes: LongFlightRoute[], choice: FlightChoice) =>
  routes.filter(({ flightType }) => flightType !== 'without_seats' && (choice === 'all' || flightType === choice));

const filterLongRoutes = (routes: LongFlightRoute[], { flights, minMiles }: LongFlightRules) => filterByFlightType(routes, flights).filter(({ miles }) => miles >= minMiles);

export function countLongFlights(routes: LongFlightRoute[], rules: LongFlightRules): LongFlightCount {
  const total = sum(filterByFlightType(routes, rules.flights).map(({ flights }) => flights));
  const long = sum(filterLongRoutes(routes, rules).map(({ flights }) => flights));
  return { flights: rules.flights, total, long, percent: total > 0 ? (long / total) * 100 : undefined };
}

export const listLongFlightDestinations = (routes: LongFlightRoute[], rules: LongFlightRules) =>
  [...Map.groupBy(filterLongRoutes(routes, rules), ({ destinationCode }) => destinationCode)]
    .map(([code, toOne]) => ({ code, miles: Math.max(...toOne.map(({ miles }) => miles)), flights: sum(toOne.map(({ flights }) => flights)) }))
    .sort((a, b) => b.flights - a.flights || a.code.localeCompare(b.code));

const measureRatio = (amount: number | null, per: number | null, scale = 1): MeasureValue =>
  amount === null || !per ? { status: 'notMeasured' } : { status: 'measured', amount, per, value: (amount / per) * scale };

function measureTakeoffsPerRunway({ takeoffs, runwayLengths }: CongestionRow): MeasureValue {
  const usable = (runwayLengths ?? []).filter((feet) => feet >= airportSettings.congestion.runway.minLengthFeet).length;
  return takeoffs === 0 || usable === 0 ? { status: 'noData' } : { status: 'measured', amount: takeoffs, per: usable, value: takeoffs / usable };
}

const congestionMeasures: Record<CongestionMeasure, (row: CongestionRow) => MeasureValue> = {
  lateFlights: (row) => measureRatio(row.lateDepartures, row.measuredDepartures, 100),
  waiting: (row) => measureRatio(row.waitingMinutes, row.measuredDepartures),
  airTrafficDelay: (row) => measureRatio(row.airTrafficDelayMinutes, row.arrivals),
  takeoffsPerRunway: measureTakeoffsPerRunway,
};

export const measureCongestion = (row: CongestionRow, measure: CongestionMeasure) => congestionMeasures[measure](row);

export function findMoreCongested(first: MeasureValue, second: MeasureValue): CongestionVerdict {
  if (first.status !== 'measured' || second.status !== 'measured') return 'unknown';
  const [a, b] = [first.amount * second.per, second.amount * first.per];
  const larger = Math.max(Math.abs(a), Math.abs(b));
  if (larger === 0 || Math.abs(a - b) * 100 < airportSettings.congestion.comparison.sameBelowPercent * larger) return 'same';
  return a > b ? 'first' : 'second';
}

export const chooseCongestionWeights = ({ weightsChosenByAi = false, ...asked }: SetCongestionWeightsInput): RememberedCongestionWeights =>
  ({ weights: shareWeights(congestionMeasureSchema.options, airportSettings.congestion.score.weightsPercent, asked), chosenByAi: weightsChosenByAi });

export function chooseComparedWeights(compared: CongestionMeasure[], ourWeights: CongestionWeights, remembered?: RememberedCongestionWeights) {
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
  const points = calculatePoints(keys, figures, onScales, weights);
  return { points, score: calculateScore(points), scoreWithOurWeights: calculateScore(calculatePoints(keys, figures, onScales, ourWeights)) };
}

export function findHigherScore(first: number | undefined, second: number | undefined): CongestionVerdict {
  if (first === undefined || second === undefined) return 'unknown';
  if (Math.abs(first - second) < airportSettings.congestion.score.closeBelowPoints) return 'same';
  return first > second ? 'first' : 'second';
}

export function describeCongestionAirport(airport: Pick<CongestionAirport, 'code' | 'city'>, { measuredDepartures, passengerTakeoffs, monthsWithDelayData }: CongestionRow): CongestionAirport {
  const covered = measuredDepartures === null || passengerTakeoffs === 0 ? undefined : Math.min(100, (measuredDepartures / passengerTakeoffs) * 100);
  const isCoverageLow = covered !== undefined && covered < airportSettings.congestion.coverage.warnBelowPercent;
  return {
    ...airport, monthsWithDelayData, hasMissingMonths: monthsWithDelayData < MONTHS_IN_YEAR, isCoverageLow,
    coveragePercent: covered === undefined ? undefined : (isCoverageLow ? Math.floor : Math.round)(covered),
  };
}

const EARTH_RADIUS_MILES = 3958.8;

export function buildVeryFullSettings(): VeryFullSettings {
  const { defaultPercent, minPercent, maxPercent } = airportSettings.unmetDemand.veryFull;
  return { ourPercent: defaultPercent, minPercent, maxPercent };
}

export function buildUnmetDemandRules() {
  const { route, estimate, largeRoute, comparison, nearby } = airportSettings.unmetDemand;
  return {
    minMonthlyFlights: route.minMonthlyFlights, lowSpreadPercent: estimate.lowSpreadShare * 100, highSpreadPercent: estimate.highSpreadShare * 100,
    maxFilledPercent: estimate.maxFilledShare * 100, largeRoutePassengers: largeRoute.minPassengersAYear, largeAirportPassengers: comparison.minPassengersAYear,
    nearbyMiles: nearby.maxDistanceMiles, nearbyPassengers: nearby.minPassengersAYear, sameBelowPercent: comparison.sameBelowPercent,
  };
}

function listCongestionRules(): ScoringRule[] {
  const { weightsPercent: ours, scales: onScales } = airportSettings.congestion.score;
  const { values } = messages.tools.compareCongestion;
  return congestionMeasureSchema.options.map((measure) => {
    const formatInUnits = (figure: number) => fillText(values[measure], { value: decimal(figure) });
    return { ...messages.method.congestionFacts[measure], weight: percent(ours[measure]), noPoints: formatInUnits(onScales[measure].from), allPoints: formatInUnits(onScales[measure].to) };
  });
}

export function buildMethodSettings(): MethodSettings {
  const { traffic, score, gateCheck, longFlight, congestion, unmetDemand } = airportSettings;
  return {
    monthsInPeriod: MONTHS_IN_YEAR,
    expansion: { comparedYears: traffic.comparedYears, closeBelowPoints: score.closeBelowPoints, ...gateCheck },
    congestion: {
      rules: listCongestionRules(), closeBelowPoints: congestion.score.closeBelowPoints, sameBelowPercent: congestion.comparison.sameBelowPercent,
      minRunwayFeet: congestion.runway.minLengthFeet, warnBelowPercent: congestion.coverage.warnBelowPercent, quietPercentile: congestion.waiting.quietPercentile,
    },
    longFlight: longFlight.notes,
    unmetDemand: { ...buildUnmetDemandRules(), shownRoutes: unmetDemand.shown.maxRoutes },
    closures: Object.entries(RUNWAY_CLOSURES).map(([airport, closure]) => ({ airport, ...closure })),
  };
}

export const calculatePercent = (part: number, whole: number) => (part / whole) * 100;

const calculateNormalDensity = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

function calculateShareBelow(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = calculateNormalDensity(z) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}

function calculateFilledShare(demand: number, spreadShare: number) {
  const spread = spreadShare * demand;
  const z = (1 - demand) / spread;
  return demand - spread * (calculateNormalDensity(z) - z * (1 - calculateShareBelow(z)));
}

export function estimateTurnedAwayPerSeat(filled: number, spreadShare: number) {
  const { maxFilledShare, maxSearchedDemandPerSeat, searchRounds } = airportSettings.unmetDemand.estimate;
  const counted = Math.min(filled, maxFilledShare);
  let [low, high]: [number, number] = [counted, maxSearchedDemandPerSeat];
  for (let round = 0; round < searchRounds; round++) {
    const middle = (low + high) / 2;
    if (calculateFilledShare(middle, spreadShare) < counted) low = middle;
    else high = middle;
  }
  return Math.max((low + high) / 2 - counted, 0);
}

export function estimateTurnedAway(flown: { passengers: number; seats: number }[]) {
  const { lowSpreadShare, highSpreadShare } = airportSettings.unmetDemand.estimate;
  const sumAtSpread = (spreadShare: number) => sum(flown.map(({ passengers, seats }) => estimateTurnedAwayPerSeat(passengers / seats, spreadShare) * seats));
  return { low: sumAtSpread(lowSpreadShare), high: sumAtSpread(highSpreadShare) };
}

export const sumTotals = (months: { passengers: number; seats: number }[]) => {
  const passengers = sum(months.map((month) => month.passengers));
  const seats = sum(months.map((month) => month.seats));
  return { passengers, seats, seatsFilled: calculatePercent(passengers, seats) };
};

const isVeryFull = ({ passengers, seats }: { passengers: number; seats: number }, percent: number) => passengers * 100 >= percent * seats;

export const calculateVeryFullShare = (months: RouteMonth[], percent: number) =>
  calculatePercent(sum(months.filter((month) => isVeryFull(month, percent)).map(({ passengers }) => passengers)), sumTotals(months).passengers);

export const findFullestMonth = (months: RouteMonth[]) =>
  [...Map.groupBy(months, ({ month }) => month)]
    .map(([month, routes]) => ({ month, seatsFilled: sumTotals(routes).seatsFilled }))
    .sort((a, b) => b.seatsFilled - a.seatsFilled || a.month.localeCompare(b.month))[0];

export function summarizeRoutes(months: RouteMonth[], veryFullPercent: number): EstimatedRoute[] {
  return [...Map.groupBy(months, ({ destinationCode }) => destinationCode)].map(([code, flown]) => {
    const { passengers, seatsFilled } = sumTotals(flown);
    const fullMonths = flown.filter((month) => isVeryFull(month, veryFullPercent)).length;
    return { code, passengers, seatsFilled, turnedAway: estimateTurnedAway(flown), fullMonths, months: flown.length, isMostlyFull: fullMonths * 2 > flown.length };
  });
}

export const pickFullestLargeRoutes = (routes: EstimatedRoute[]): LargeRoute[] =>
  routes.filter(({ passengers }) => passengers >= airportSettings.unmetDemand.largeRoute.minPassengersAYear)
    .sort((a, b) => b.seatsFilled - a.seatsFilled || b.passengers - a.passengers)
    .slice(0, airportSettings.unmetDemand.shown.maxRoutes)
    .map(({ code, passengers, seatsFilled }) => ({ code, passengers, seatsFilled }));

export const pickLargestEstimates = (routes: EstimatedRoute[]) =>
  routes.filter(({ turnedAway }) => Math.round(turnedAway.high) > 0).sort((a, b) => b.turnedAway.high - a.turnedAway.high || a.code.localeCompare(b.code)).slice(0, airportSettings.unmetDemand.shown.maxRoutes);

export function calculateMedian(values: number[]) {
  if (values.length === 0) return undefined;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function compareToTypical(value: number, typical: number): ComparedTo {
  const larger = Math.max(value, typical);
  if (larger === 0 || Math.abs(value - typical) * 100 < airportSettings.unmetDemand.comparison.sameBelowPercent * larger) return 'same';
  return value > typical ? 'higher' : 'lower';
}

export function compareWithLargeAirports(own: { low: number; high: number }, levels: FillLevel[]) {
  const shares = [...Map.groupBy(levels, ({ code }) => code).values()].map((airport) => {
    const { low, high } = estimateTurnedAway(airport);
    const { passengers } = sumTotals(airport);
    return { low: calculatePercent(low, passengers), high: calculatePercent(high, passengers) };
  });
  const [low, high] = [calculateMedian(shares.map((share) => share.low)), calculateMedian(shares.map((share) => share.high))];
  if (low === undefined || high === undefined) return { airports: 0 };
  return { airports: shares.length, share: { low, high }, comparedTo: compareToTypical(own.high, high) };
}

export function listDelayClues(own: CongestionRow, all: CongestionRow[]): DelayClue[] {
  return delayMeasureSchema.options.map((measure) => {
    const value = measureCongestion(own, measure);
    const typical = calculateMedian(all.flatMap((row) => {
      const found = measureCongestion(row, measure);
      return found.status === 'measured' ? [found.value] : [];
    }));
    if (value.status !== 'measured' || typical === undefined) return { measure, value, median: typical };
    const verdict = findMoreCongested({ ...value, amount: value.value, per: 1 }, { status: 'measured', amount: typical, per: 1, value: typical });
    return { measure, value, median: typical, comparedTo: verdict === 'first' ? 'higher' : verdict === 'second' ? 'lower' : 'same' };
  });
}

export function findClosureDuring(code: string, firstMonth: string, newestMonth: string) {
  const closure = RUNWAY_CLOSURES[code];
  const toMonth = (day: string) => day.slice(0, 7);
  return closure && toMonth(closure.from) <= toMonth(newestMonth) && toMonth(closure.until) >= toMonth(firstMonth) ? closure : undefined;
}

function calculateMilesBetween(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const halfChord = Math.sin(radians(to.latitude - from.latitude) / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(halfChord));
}

export function findNearbyAirports(code: string, places: AirportPlace[], totals: AirportTotal[]): NearbyAirport[] | undefined {
  const { maxDistanceMiles, minPassengersAYear } = airportSettings.unmetDemand.nearby;
  const locate = (place: AirportPlace) => (place.latitude === null || place.longitude === null ? [] : [{ ...place, latitude: place.latitude, longitude: place.longitude }]);
  const [own] = places.filter((place) => place.code === code).flatMap(locate);
  if (!own) return undefined;
  const flown = new Map(totals.map((total) => [total.code, total]));
  return places.flatMap(locate).flatMap((place) => {
    const total = flown.get(place.code);
    const miles = calculateMilesBetween(own, place);
    if (place.code === code || !total || total.passengers < minPassengersAYear || miles > maxDistanceMiles) return [];
    return [{ code: place.code, city: place.city, miles, passengers: total.passengers, seatsFilled: calculatePercent(total.passengers, total.seats) }];
  }).sort((a, b) => a.miles - b.miles);
}
