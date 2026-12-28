import 'server-only';
import { InvalidInputError } from '@/common/errors/errors';
import { isRefreshSecret } from '@/server/infra/refresh-secret';
import { airportSettings } from './config';
import { countLongHaul, fetchNewTrafficMonths, findAirportTraffic, findDataEnd, findDelays, findLongHaulRoutes, findOpenAirports, findPlaceNames, findRouteMonths, findTrafficMonths, forgetTables } from './repository';
import type { CompareCongestionInput, EstimateUnmetDemandInput, FindAirportsInput, LongHaulShareInput, LookUpTrafficInput, RankCandidatesInput } from './schemas';
import type { AirportTraffic, Congestion, DelayFigures, FlightCounts, UnmetRoute } from './types';
import { estimateRoutes, expansionFigures, extraFlightsPerDay, growthPeriod, leadersOf, matchNames, measureCongestion, percentOf, rangeShares, scoreCandidate, sumByYear, sumRanges, temporaryLimitOf, withShares } from './utils';

const isLarge = ({ passengers }: AirportTraffic) => passengers >= airportSettings.largeAirport.minPassengers;
const filledOf = ({ passengers, seats }: { passengers: number; seats: number }) => (passengers / seats) * 100;

const trafficUntil = (dataUntil: string) => findAirportTraffic(dataUntil, growthPeriod(dataUntil).yearEnds);

export async function rankCandidates({ region, airports: names = [], minPassengers = 0, rankBy = 'score' }: RankCandidatesInput) {
  const dataUntil = await findDataEnd(['airport_traffic']);
  const growth = growthPeriod(dataUntil);
  const traffic = await trafficUntil(dataUntil);
  const { clear, unclear, notFound } = matchNames(traffic, names, airportSettings.largeAirport.minPassengers);
  const namedCodes = new Set(clear.flatMap(({ found }) => found.map(({ code }) => code)));
  const flying = traffic.filter(({ passengers }) => passengers > 0);
  const asked = flying.filter((airport) => (region ? airport.region === region : namedCodes.has(airport.code)));
  const wanted = asked.filter(({ passengers }) => passengers >= minPassengers).sort((a, b) => b.passengers - a.passengers);

  const measured = new Map(flying.map((airport) => [airport.code, expansionFigures(airport)]));
  const compared = Map.groupBy([...measured.values()].filter((figures) => typeof figures === 'object'), (figures) => figures.region);
  const results = wanted.map(({ code, city }) => {
    const figures = measured.get(code);
    if (typeof figures !== 'object') return { unscored: { code, city, reason: figures ?? ('noHistory' as const) } };
    const candidate = scoreCandidate(figures, compared.get(figures.region) ?? []);
    return candidate ? { candidate } : { unscored: { code, city, reason: 'noOthers' as const } };
  });
  const scored = results.flatMap(({ candidate }) => candidate ?? []).sort((a, b) => b[rankBy] - a[rankBy] || b.passengers - a.passengers);
  const unscored = results.flatMap(({ unscored: airport }) => airport ?? []);
  const named = names.length > 0;
  const leaders = leadersOf(scored, ({ score }) => score).sort((a, b) => b.score - a.score);
  const others = scored.filter((airport) => !leaders.includes(airport));
  const nextScore = Math.max(...others.map(({ score }) => score));

  return {
    candidates: scored.slice(0, airportSettings.ranking.maxShownAirports), total: scored.length, dataUntil, growth, minPassengers, rankBy, region, unclear,
    leaders, next: others.filter(({ score }) => score === nextScore), leadersWithoutGates: leadersOf(scored, ({ scoreWithoutGates }) => scoreWithoutGates).sort((a, b) => b.scoreWithoutGates - a.scoreWithoutGates),
    unscored: named ? unscored : unscored.slice(0, airportSettings.ranking.maxNamedUnscored), moreUnscored: named ? 0 : Math.max(unscored.length - airportSettings.ranking.maxNamedUnscored, 0),
    notFound: [...notFound, ...clear.filter(({ found }) => !found.some(({ passengers }) => passengers > 0)).map(({ text }) => text)],
    tooSmall: clear.filter(({ found }) => found.some(({ passengers }) => passengers > 0) && !found.some(({ passengers }) => passengers >= Math.max(minPassengers, 1))).map(({ text }) => text),
  };
}

async function newTrafficMonths(airportIds: number[], after: string) {
  try {
    return { months: await fetchNewTrafficMonths(airportIds, after), answered: true };
  } catch (error) {
    console.error('[lookUpTraffic] live traffic', error);
    return { months: [], answered: false };
  }
}

export async function lookUpTraffic({ airports: names, fromYear, toYear }: LookUpTrafficInput) {
  const thisYear = new Date().getFullYear();
  const [first, last] = [fromYear ?? thisYear - airportSettings.trafficLookup.maxYears + 1, toYear ?? thisYear];
  const savedUntil = await findDataEnd(['airport_traffic']);
  const { clear, unclear, notFound } = matchNames(await trafficUntil(savedUntil), names, airportSettings.largeAirport.minPassengers);
  const named = [...new Map(clear.flatMap(({ found }) => found.map((airport) => [airport.id, airport]))).values()];
  const ids = named.map(({ id }) => id);
  const needsLive = ids.length > 0 && `${last}-12-31` > savedUntil;
  const [saved, live] = await Promise.all([ids.length > 0 ? findTrafficMonths(ids, first, last) : [], needsLive ? newTrafficMonths(ids, savedUntil) : undefined]);
  const added = (live?.months ?? []).filter(({ month }) => month > savedUntil && Number(month.slice(0, 4)) >= first && Number(month.slice(0, 4)) <= last);
  const months = [...saved.filter(({ month }) => month <= savedUntil), ...added];

  return {
    airports: named.map(({ id, code, city }) => ({ code, city, years: sumByYear(months.filter(({ airportId }) => airportId === id)) })), savedUntil, unclear, notFound,
    live: !live ? ('notNeeded' as const) : !live.answered ? ('noAnswer' as const) : added.length > 0 ? ('added' as const) : ('nothingNew' as const),
  };
}

export async function placeNames() {
  const names = await findPlaceNames();
  if (names.regions.length === 0 || names.states.length === 0) throw new Error('No regions or states in the database: run npm run db:seed and npm run load:airports');
  return names;
}

export async function findAirports({ region, state, place = '' }: FindAirportsInput) {
  const filter = region ? { region } : state ? { state } : { place };
  return { ...(await findOpenAirports(filter, airportSettings.findAirports.maxListedAirports)), searchedFor: region ?? state ?? place };
}

export async function longHaulShare({ airports: names, miles = airportSettings.longHaul.minMiles }: LongHaulShareInput) {
  const dataUntil = await findDataEnd(['airport_traffic', 'route_traffic']);
  const { clear, unclear, notFound } = matchNames(await trafficUntil(dataUntil), names, airportSettings.largeAirport.minPassengers);
  const named = [...new Map(clear.flatMap(({ found }) => found.map((airport) => [airport.id, airport]))).values()];
  const ids = named.map(({ id }) => id);
  const [counts, routes] = ids.length > 0 ? await Promise.all([countLongHaul(ids, miles, airportSettings.longHaul.marginMiles, dataUntil), findLongHaulRoutes(ids, miles, dataUntil)]) : [[], []];

  const totalOf = (parts: FlightCounts[]) =>
    parts.reduce<FlightCounts>((sum, part) => ({ flights: sum.flights + part.flights, longHaul: sum.longHaul + part.longHaul, ifShorter: sum.ifShorter + part.ifShorter, ifLonger: sum.ifLonger + part.ifLonger }), { flights: 0, longHaul: 0, ifShorter: 0, ifLonger: 0 });
  const airports = named.map(({ id, code, city }) => {
    const own = counts.filter(({ airportId }) => airportId === id);
    return {
      code, city, all: withShares(totalOf(own)), passenger: withShares(totalOf(own.filter(({ cargoOnly }) => !cargoOnly))), cargo: withShares(totalOf(own.filter(({ cargoOnly }) => cargoOnly))),
      routes: routes.filter(({ airportId }) => airportId === id).slice(0, airportSettings.longHaul.maxShownRoutes),
    };
  });
  return { airports: airports.filter(({ all }) => all.flights > 0), miles, otherMiles: { shorter: miles - airportSettings.longHaul.marginMiles, longer: miles + airportSettings.longHaul.marginMiles }, dataUntil, unclear, notFound: [...notFound, ...airports.filter(({ all }) => all.flights === 0).map(({ code }) => code)] };
}

async function delayFigures(traffic: AirportTraffic[], until: string): Promise<DelayFigures[]> {
  const airports = new Map(traffic.map((airport) => [airport.id, airport]));
  return (await findDelays(until)).flatMap(({ airportId, departures, late, arrivals, airTraffic, extraTaxi }) => {
    const airport = airports.get(airportId);
    if (!airport || !isLarge(airport) || departures < airportSettings.congestion.minTrackedFlights || arrivals === 0) return [];
    return [{
      code: airport.code, city: airport.city, extraTaxi: extraTaxi / departures, lateShare: (late / departures) * 100, airTrafficDelay: airTraffic / arrivals,
      coverage: Math.min((departures / airport.flights) * 100, 100),
    }];
  });
}

const withLimit = (congestion: Congestion | undefined, dataUntil: string): Congestion | undefined => congestion && { ...congestion, limit: temporaryLimitOf(congestion.code, dataUntil) };

export async function compareCongestion({ airports: names }: CompareCongestionInput) {
  const dataUntil = await findDataEnd(['airport_traffic', 'on_time']);
  const traffic = await trafficUntil(dataUntil);
  const { clear, unclear, notFound } = matchNames(traffic, names, airportSettings.largeAirport.minPassengers);
  const compared = await delayFigures(traffic, dataUntil);
  const codes = new Set(clear.flatMap(({ found }) => found.map(({ code }) => code)));
  const wanted = compared.filter(({ code }) => codes.has(code));
  const airports = wanted.flatMap((airport) => withLimit(measureCongestion(airport, compared), dataUntil) ?? []).sort((a, b) => b.score - a.score);
  const measured = new Set(wanted.map(({ code }) => code));
  const scored = new Set(airports.map(({ code }) => code));

  return {
    airports, leaders: leadersOf(airports, ({ score }) => score, airportSettings.congestion.closeBelowScore), comparedWith: compared.length, dataUntil, unclear, notFound,
    noDelayData: clear.filter(({ found }) => !found.some(({ code }) => measured.has(code))).map(({ text }) => text),
    notCompared: wanted.filter(({ code }) => !scored.has(code)).map(({ code, city }) => ({ code, city })),
  };
}

const totalsOf = (routes: UnmetRoute[]) => ({
  passengers: routes.reduce((sum, { passengers }) => sum + passengers, 0), departures: routes.reduce((sum, { departures }) => sum + departures, 0),
  turnedAway: sumRanges(routes.map(({ turnedAway }) => turnedAway)),
});

export async function estimateUnmetDemand({ airport: name }: EstimateUnmetDemandInput) {
  const dataUntil = await findDataEnd(['airport_traffic', 'route_traffic', 'on_time']);
  const traffic = await trafficUntil(dataUntil);
  const { clear, unclear, notFound } = matchNames(traffic, [name], airportSettings.largeAirport.minPassengers);
  const found = clear.flatMap((match) => match.found);
  if (found.length !== 1) {
    const options = found.map(({ city, name: airportName, code }) => `${airportName}, ${city} (${code})`);
    return { unclear: options.length > 0 ? [{ text: name, options }] : unclear, notFound };
  }

  const [airport] = found;
  const neighbours = traffic.filter((other) => other.cityAreaId === airport.cityAreaId && other.id !== airport.id && isLarge(other) && other.seats > 0);
  const [months, delays, nearby] = await Promise.all([
    findRouteMonths(airport.id, dataUntil), delayFigures(traffic, dataUntil),
    Promise.all(neighbours.map(async (other) => ({ code: other.code, city: other.city, filled: filledOf(other), ...totalsOf(estimateRoutes(await findRouteMonths(other.id, dataUntil))) }))),
  ]);
  const routes = estimateRoutes(months);
  const reason = airport.seats === 0 ? ('noSeats' as const) : routes.length === 0 ? ('noRoutes' as const) : undefined;
  if (reason) return { unclear, notFound, cannotEstimate: { code: airport.code, city: airport.city, reason } };
  const own = delays.find(({ code }) => code === airport.code);
  const filled = filledOf(airport);
  const totals = totalsOf(routes);
  const shown = routes.slice(0, airportSettings.unmetDemand.maxShownRoutes);

  return {
    unclear, notFound,
    estimate: {
      code: airport.code, city: airport.city, dataUntil, filled, ...totals, shares: rangeShares(totals.turnedAway, totals.passengers), extraFlights: extraFlightsPerDay(totals.turnedAway, totals.passengers, totals.departures),
      shownRoutesShare: percentOf(totalsOf(shown).turnedAway.high, totals.turnedAway.high), routes: shown.map((route) => ({ ...route, filled: filledOf(route) })), routeCount: routes.length,
      nearby: nearby.filter(({ passengers }) => passengers > 0).map((other) => ({ ...other, shares: rangeShares(other.turnedAway, other.passengers) })),
      congestion: own && withLimit(measureCongestion(own, delays), dataUntil),
      future: airport.forecastEnd > 0 && filled > 0 ? { year: airportSettings.forecast.toYear, passengers: airport.forecastEnd, moreSeats: airport.forecastEnd / (filled / 100) - airport.seats } : undefined,
    },
  };
}

export function refreshTables({ secret, tables }: { secret: string; tables: string[] }) {
  if (!isRefreshSecret(secret)) throw new InvalidInputError();
  forgetTables(tables);
}
