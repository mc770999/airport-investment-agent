import 'server-only';
import { airportSettings } from './config';
import { measureCongestion } from './congestion';
import { findDelays } from './delays-repository';
import { figuresOf, hasFigures, normalFor } from './figures';
import { matchNames } from './names';
import { findOpenAirports, findPlaceNames } from './places-repository';
import { countLongHaul, findLongHaulRoutes, findRouteMonths } from './routes-repository';
import { type CompareCongestionInput, type EstimateUnmetDemandInput, type FindAirportsInput, type LongHaulShareInput, type RankCandidatesInput } from './schemas';
import { judgeAirport } from './scoring';
import { findAirportTraffic, findDataEnd } from './traffic-repository';
import type { AirportTraffic, DelayFigures, FlightCounts, Verdict } from './types';
import { estimateRoutes, sumRanges } from './unmet-demand';

const VERDICT_ORDER: Verdict[] = ['strong', 'possible', 'weak'];

const isLarge = ({ passengers }: AirportTraffic) => passengers >= airportSettings.largeAirport.minPassengers;
const filledOf = ({ passengers, seats }: { passengers: number; seats: number }) => (passengers / seats) * 100;

export async function rankCandidates({ region, airports: names = [], minPassengers = airportSettings.largeAirport.minPassengers, rankBy = 'addedPassengers' }: RankCandidatesInput) {
  const dataUntil = await findDataEnd(['airport_traffic']);
  const traffic = await findAirportTraffic(dataUntil);
  const allPassengers = traffic.reduce((sum, { passengers }) => sum + passengers, 0);
  const compared = traffic.filter((airport) => isLarge(airport) && hasFigures(airport)).map((airport) => figuresOf(airport, allPassengers));

  const { clear, unclear, notFound } = matchNames(traffic, names, minPassengers);
  const large = ({ passengers }: { passengers: number }) => passengers >= minPassengers;
  const namedCodes = new Set(clear.flatMap(({ found }) => found.map(({ code }) => code)));
  const ranked = compared
    .filter((airport) => large(airport) && (region ? airport.region === region : namedCodes.has(airport.code)))
    .map((airport) => judgeAirport(airport, normalFor(airport, compared)))
    .sort((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) || b[rankBy] - a[rankBy]);

  const unjudged = traffic
    .filter((airport) => large(airport) && !hasFigures(airport) && (region ? airport.region === region : namedCodes.has(airport.code)))
    .map(({ code, city, forecastStart, forecastEnd }) => ({ code, city, reason: Math.min(forecastStart, forecastEnd) > 0 ? ('noHistory' as const) : ('noForecast' as const) }));

  return {
    candidates: ranked.slice(0, airportSettings.ranking.maxShownAirports), total: ranked.length, dataUntil, minPassengers, rankBy, unclear, notFound, unjudged,
    tooSmall: clear.filter(({ found }) => !found.some(large)).map(({ text }) => text),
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
  const { clear, unclear, notFound } = matchNames(await findAirportTraffic(dataUntil), names, airportSettings.largeAirport.minPassengers);
  const named = [...new Map(clear.flatMap(({ found }) => found.map((airport) => [airport.id, airport]))).values()];
  const ids = named.map(({ id }) => id);
  const [counts, routes] = ids.length > 0 ? await Promise.all([countLongHaul(ids, miles, airportSettings.longHaul.marginMiles, dataUntil), findLongHaulRoutes(ids, miles, dataUntil)]) : [[], []];

  const totalOf = (parts: FlightCounts[]) =>
    parts.reduce<FlightCounts>((sum, part) => ({ flights: sum.flights + part.flights, longHaul: sum.longHaul + part.longHaul, ifShorter: sum.ifShorter + part.ifShorter, ifLonger: sum.ifLonger + part.ifLonger }), { flights: 0, longHaul: 0, ifShorter: 0, ifLonger: 0 });
  const airports = named.map(({ id, code, city }) => {
    const own = counts.filter(({ airportId }) => airportId === id);
    return {
      code, city, all: totalOf(own), passenger: totalOf(own.filter(({ cargoOnly }) => !cargoOnly)), cargo: totalOf(own.filter(({ cargoOnly }) => cargoOnly)),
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

export async function compareCongestion({ airports: names }: CompareCongestionInput) {
  const dataUntil = await findDataEnd(['airport_traffic', 'on_time']);
  const traffic = await findAirportTraffic(dataUntil);
  const { clear, unclear, notFound } = matchNames(traffic, names, airportSettings.largeAirport.minPassengers);
  const compared = await delayFigures(traffic, dataUntil);
  const codes = new Set(clear.flatMap(({ found }) => found.map(({ code }) => code)));
  const wanted = compared.filter(({ code }) => codes.has(code));
  const airports = wanted.flatMap((airport) => measureCongestion(airport, compared) ?? []).sort((a, b) => b.score - a.score);
  const measured = new Set(wanted.map(({ code }) => code));
  const scored = new Set(airports.map(({ code }) => code));

  return {
    airports, comparedWith: compared.length, dataUntil, unclear, notFound,
    noDelayData: clear.filter(({ found }) => !found.some(({ code }) => measured.has(code))).map(({ text }) => text),
    notCompared: wanted.filter(({ code }) => !scored.has(code)).map(({ code, city }) => ({ code, city })),
  };
}

export async function estimateUnmetDemand({ airport: name }: EstimateUnmetDemandInput) {
  const dataUntil = await findDataEnd(['airport_traffic', 'route_traffic', 'on_time']);
  const traffic = await findAirportTraffic(dataUntil);
  const { clear, unclear, notFound } = matchNames(traffic, [name], airportSettings.largeAirport.minPassengers);
  const found = clear.flatMap((match) => match.found);
  if (found.length !== 1) {
    const options = found.map(({ city, name: airportName, code }) => `${airportName}, ${city} (${code})`);
    return { unclear: options.length > 0 ? [{ text: name, options }] : unclear, notFound };
  }

  const [airport] = found;
  const [months, delays] = await Promise.all([findRouteMonths(airport.id, dataUntil), delayFigures(traffic, dataUntil)]);
  const routes = estimateRoutes(months);
  const reason = airport.seats === 0 ? ('noSeats' as const) : routes.length === 0 ? ('noRoutes' as const) : undefined;
  if (reason) return { unclear, notFound, cannotEstimate: { code: airport.code, city: airport.city, reason } };
  const totals = routes.reduce((sum, { passengers, departures }) => ({ passengers: sum.passengers + passengers, departures: sum.departures + departures }), { passengers: 0, departures: 0 });
  const own = delays.find(({ code }) => code === airport.code);
  const filled = filledOf(airport);

  return {
    unclear, notFound,
    estimate: {
      code: airport.code, city: airport.city, dataUntil, filled, ...totals, turnedAway: sumRanges(routes.map(({ turnedAway }) => turnedAway)),
      routes: routes.slice(0, airportSettings.unmetDemand.maxShownRoutes).map((route) => ({ ...route, filled: filledOf(route) })), routeCount: routes.length,
      nearby: traffic.filter((other) => other.cityAreaId === airport.cityAreaId && other.id !== airport.id && isLarge(other) && other.seats > 0).map((other) => ({ code: other.code, city: other.city, filled: filledOf(other) })),
      congestion: own && measureCongestion(own, delays),
      future: airport.forecastEnd > 0 && filled > 0 ? { year: airportSettings.forecast.toYear, passengers: airport.forecastEnd, moreSeats: airport.forecastEnd / (filled / 100) - airport.seats } : undefined,
    },
  };
}
