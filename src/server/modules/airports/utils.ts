import { airportSettings } from './config';
import { DAYS_IN_YEAR, RUNWAY_CLOSURES } from './constants';
import type {
  AirportFigures, AirportTraffic, Candidate, Congestion, CongestionLevel, DelayFigures, FlightCounts, LongHaulShares, RouteMonthFigures, TrafficMonth, TrafficYear, UnmetRange, UnmetRoute, UnscoredReason,
} from './types';

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function findNamed(airports: AirportTraffic[], text: string) {
  const byCode = airports.filter(({ code }) => code === text.toUpperCase());
  if (byCode.length > 0) return byCode;
  const name = plain(text);
  const byCity = airports.filter(({ city }) => plain(city) === name || plain(city.split(',')[0]) === name);
  if (byCity.length > 0) return byCity;
  return name.length < airportSettings.names.minPartialMatchCharacters ? [] : airports.filter((airport) => ` ${plain(airport.name)} `.includes(` ${name} `));
}

export function matchNames(airports: AirportTraffic[], names: string[], minPassengers: number) {
  const large = ({ passengers }: AirportTraffic) => passengers >= minPassengers;
  const matches = names.map((text) => {
    const found = findNamed(airports, text);
    return { text, found: found.some(large) ? found.filter(large) : found };
  });
  const isUnclear = ({ found }: (typeof matches)[number]) => new Set(found.map(({ city }) => city)).size > 1;

  return {
    clear: matches.filter((match) => match.found.length > 0 && !isUnclear(match)),
    unclear: matches.filter(isUnclear).map(({ text, found }) => ({ text, options: found.slice(0, airportSettings.names.maxUnclearOptions).map(({ city, code }) => `${city} (${code})`) })),
    notFound: matches.filter(({ found }) => found.length === 0).map(({ text }) => text),
  };
}

const lastDayOfMonth = (day: string, yearsBefore: number) => new Date(Date.UTC(Number(day.slice(0, 4)) - yearsBefore, Number(day.slice(5, 7)), 0)).toISOString().slice(0, 10);

export function growthPeriod(dataUntil: string) {
  const { maxYears, covidUntil } = airportSettings.growth;
  const startsAfterCovid = (yearsBefore: number) => lastDayOfMonth(dataUntil, yearsBefore + 1) >= covidUntil;
  const years = Array.from({ length: maxYears - 1 }, (_, i) => maxYears - 1 - i).find(startsAfterCovid);
  if (!years) throw new Error('The traffic data has no normal year to count growth from');
  return { years, yearEnds: Array.from({ length: years + 1 }, (_, i) => lastDayOfMonth(dataUntil, years - i)) };
}

function recentFirstGrowth(yearly: number[]) {
  const changes = yearly.slice(1).map((passengers, i) => passengers / yearly[i]);
  const totalWeight = (changes.length * (changes.length + 1)) / 2;
  return (changes.reduce((growth, change, i) => growth * change ** ((i + 1) / totalWeight), 1) - 1) * 100;
}

export function expansionFigures({ code, city, region, passengers, yearlyPassengers, seats, gates }: AirportTraffic): AirportFigures | UnscoredReason {
  if (!gates) return 'noGates';
  if (!region) return 'noOthers';
  if (Math.min(passengers, seats, ...yearlyPassengers) <= 0) return 'noHistory';
  return {
    code, city, region, passengers, gates, growth: recentFirstGrowth(yearlyPassengers), seatsFilled: (passengers / seats) * 100, passengersPerGate: passengers / gates,
    yearlyChanges: yearlyPassengers.slice(1).map((after, i) => (after / yearlyPassengers[i] - 1) * 100),
  };
}

const averageOf = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

function placeAmong<Figure extends string>(own: Record<Figure, number>, others: Record<Figure, number>[], figure: Figure) {
  return (others.filter((other) => other[figure] < own[figure]).length / others.length) * 100;
}

export function scoreCandidate(airport: AirportFigures, region: AirportFigures[]): Candidate | undefined {
  const others = region.filter(({ code }) => code !== airport.code);
  if (others.length === 0) return undefined;
  const places = { growth: placeAmong(airport, others, 'growth'), seatsFilled: placeAmong(airport, others, 'seatsFilled'), passengersPerGate: placeAmong(airport, others, 'passengersPerGate') };
  return { ...airport, places, score: averageOf(Object.values(places)), scoreWithoutGates: averageOf([places.growth, places.seatsFilled]), comparedWith: others.length };
}

export function leadersOf<Scored>(airports: Scored[], scoreOf: (airport: Scored) => number, closeBelow: number = airportSettings.ranking.closeBelowScore) {
  const best = Math.max(...airports.map(scoreOf));
  return airports.filter((airport) => best - scoreOf(airport) < closeBelow);
}

export const percentOf = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : null);

export const withShares = (counts: FlightCounts): LongHaulShares => ({
  ...counts, share: percentOf(counts.longHaul, counts.flights), shareIfShorter: percentOf(counts.ifShorter, counts.flights), shareIfLonger: percentOf(counts.ifLonger, counts.flights),
});

export function rangeShares({ low, high }: UnmetRange, passengers: number) {
  return { low: percentOf(low, passengers), high: percentOf(high, passengers) };
}

export function extraFlightsPerDay({ low, high }: UnmetRange, passengers: number, departures: number): UnmetRange {
  const perFlight = passengers / departures;
  return passengers > 0 ? { low: low / perFlight / DAYS_IN_YEAR, high: high / perFlight / DAYS_IN_YEAR } : { low: 0, high: 0 };
}

export function sumByYear(months: TrafficMonth[]): TrafficYear[] {
  const years = Map.groupBy(months.toSorted((a, b) => a.month.localeCompare(b.month)), ({ month }) => Number(month.slice(0, 4)));
  return [...years].map(([year, inYear]) => {
    const total = (figure: 'departures' | 'passengers' | 'seats' | 'internationalPassengers') => inYear.reduce((sum, month) => sum + month[figure], 0);
    const [passengers, seats] = [total('passengers'), total('seats')];
    return { year, firstMonth: inYear[0].month, lastMonth: inYear[inYear.length - 1].month, departures: total('departures'), passengers, seats, filled: percentOf(passengers, seats), internationalPassengers: total('internationalPassengers') };
  });
}

const levelOf = (score: number): CongestionLevel => (score >= airportSettings.congestion.highFromScore ? 'high' : score >= airportSettings.congestion.mediumFromScore ? 'medium' : 'low');

export function measureCongestion(airport: DelayFigures, compared: DelayFigures[]): Congestion | undefined {
  const others = compared.filter(({ code }) => code !== airport.code);
  if (others.length === 0) return undefined;
  const places = { extraTaxi: placeAmong(airport, others, 'extraTaxi'), lateShare: placeAmong(airport, others, 'lateShare'), airTrafficDelay: placeAmong(airport, others, 'airTrafficDelay') };
  const score = averageOf(Object.values(places));
  return { ...airport, places, score, level: levelOf(score) };
}

export function temporaryLimitOf(code: string, dataUntil: string) {
  const limit = RUNWAY_CLOSURES[code];
  if (!limit) return undefined;
  const yearStart = `${Number(dataUntil.slice(0, 4)) - 1}${dataUntil.slice(4)}`;
  return limit.from <= dataUntil && limit.until > yearStart ? limit : undefined;
}

const density = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

function shareBelow(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = density(z) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}

function filledShare(demand: number, swing: number) {
  const spread = swing * demand;
  const z = (1 - demand) / spread;
  return demand - spread * (density(z) - z * (1 - shareBelow(z)));
}

export function turnedAwayPerSeat(filled: number, swing: number) {
  const counted = Math.min(filled, airportSettings.unmetDemand.maxFilledShare);
  let low = counted;
  let high: number = airportSettings.unmetDemand.maxSearchedDemandPerSeat;
  for (let round = 0; round < airportSettings.unmetDemand.searchRounds; round++) {
    const middle = (low + high) / 2;
    if (filledShare(middle, swing) < counted) low = middle;
    else high = middle;
  }
  return Math.max((low + high) / 2 - counted, 0);
}

const add = (a: UnmetRange, b: UnmetRange): UnmetRange => ({ low: a.low + b.low, high: a.high + b.high });

export const sumRanges = (ranges: UnmetRange[]) => ranges.reduce(add, { low: 0, high: 0 });

export function estimateRoutes(months: RouteMonthFigures[]): UnmetRoute[] {
  const routes = new Map<string, UnmetRoute>();

  for (const { code, city, passengers, seats, departures } of months) {
    if (departures < airportSettings.unmetDemand.minMonthlyFlights || seats === 0) continue;
    const filled = passengers / seats;
    const turnedAway = { low: turnedAwayPerSeat(filled, airportSettings.demandSwing.lowShare) * seats, high: turnedAwayPerSeat(filled, airportSettings.demandSwing.highShare) * seats };
    const route = routes.get(code) ?? { code, city, passengers: 0, seats: 0, departures: 0, turnedAway: { low: 0, high: 0 } };
    routes.set(code, { ...route, passengers: route.passengers + passengers, seats: route.seats + seats, departures: route.departures + departures, turnedAway: add(route.turnedAway, turnedAway) });
  }
  return [...routes.values()].sort((a, b) => b.turnedAway.high - a.turnedAway.high);
}
