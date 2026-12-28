import { and, asc, between, count, desc, eq, gt, gte, ilike, inArray, isNull, lte, or, type SQL, sql, sum } from 'drizzle-orm';
import { db } from '@/server/db';
import { dbCache, revalidateDbCache } from '@/server/db/cache';
import { airportSettings } from './config';
import { AIRPORT_TRAFFIC_API } from './constants';
import { trafficApiRows } from './schemas';
import { airportGates, airportHours, airportMonths, airports, cityAreas, countries, dataSources, forecasts, quietTaxi, regions, routeMonths, states } from './tables';
import type { AirportTraffic, FlightShare, LongHaulRoute, PlaceNames, RouteMonthFigures, TrafficMonth } from './types';

export type PlaceFilter = { region: string } | { state: string } | { place: string };

const startsWith = (text: string) => `${text.replace(/[\\%_]/g, '\\$&')}%`;

function inPlace(filter: PlaceFilter): SQL | undefined {
  if ('region' in filter) return eq(states.region, filter.region);
  if ('state' in filter) return eq(airports.stateCode, filter.state);
  const { place } = filter;
  return or(
    eq(airports.code, place.toUpperCase()), ilike(airports.city, startsWith(place)), ilike(cityAreas.name, startsWith(place)),
    ilike(airports.name, `%${startsWith(place)}`), ilike(countries.name, startsWith(place).slice(0, -1)),
  );
}

export const findPlaceNames = dbCache(async (): Promise<PlaceNames> => {
  const [regionRows, stateRows] = await Promise.all([
    db.select().from(regions).orderBy(asc(regions.name)),
    db.selectDistinct({ code: states.code }).from(states).innerJoin(airports, eq(airports.stateCode, states.code)).where(eq(airports.countryCode, 'US')).orderBy(asc(states.code)),
  ]);
  return { regions: regionRows.map(({ name }) => name), states: stateRows.map(({ code }) => code) };
}, 'place-names', [regions, states, airports]);

export async function findOpenAirports(filter: PlaceFilter, limit: number) {
  const where = and(eq(airports.closed, false), or(isNull(airports.publicUse), eq(airports.publicUse, true)), inPlace(filter));
  const rows = db
    .select({ code: airports.code, name: airports.name, city: airports.city, cityArea: cityAreas.name })
    .from(airports)
    .innerJoin(cityAreas, eq(airports.cityAreaId, cityAreas.id))
    .innerJoin(countries, eq(airports.countryCode, countries.code))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .where(where)
    .orderBy(asc(airports.city), asc(airports.name))
    .limit(limit);
  const total = db
    .select({ total: count() })
    .from(airports)
    .innerJoin(cityAreas, eq(airports.cityAreaId, cityAreas.id))
    .innerJoin(countries, eq(airports.countryCode, countries.code))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .where(where);

  const [found, [{ total: matches }]] = await Promise.all([rows, total]);
  return { airports: found, total: matches };
}

type DataSource = 'airport_traffic' | 'route_traffic' | 'on_time';

export const findDataEnd = dbCache(async (names: DataSource[]) => {
  const sources = await db.select({ coversUntil: dataSources.coversUntil }).from(dataSources).where(inArray(dataSources.name, names)).orderBy(asc(dataSources.coversUntil));
  if (sources.length < names.length) throw new Error(`Not all of this data has been loaded: ${names}`);
  return sources[0].coversUntil;
}, 'data-end', [dataSources]);

export const findAirportTraffic = dbCache(async (trafficEnd: string, yearEnds: string[]): Promise<AirportTraffic[]> => {
  const yearStart = sql`(${trafficEnd}::date - interval '1 year')::date`;
  const firstYearStart = sql`(${yearEnds[0]}::date - interval '1 year')::date`;
  const thisYear = gt(airportMonths.month, yearStart);
  const inYear = (end: string) => sql`coalesce(sum(${airportMonths.passengers}) filter (where ${airportMonths.month} > (${end}::date - interval '1 year')::date and ${airportMonths.month} <= ${end}::date), 0)`;
  const total = (column: typeof airportMonths.passengers | typeof airportMonths.seats | typeof airportMonths.departures, when: ReturnType<typeof gt>) => sql<number>`coalesce(sum(${column}) filter (where ${when}), 0)`.mapWith(Number);

  return db
    .select({
      id: airports.id, cityAreaId: airports.cityAreaId, flights: total(airportMonths.departures, thisYear),
      code: airports.code, name: airports.name, city: airports.city, region: states.region,
      passengers: total(airportMonths.passengers, thisYear), seats: total(airportMonths.seats, thisYear), yearlyPassengers: sql<number[]>`json_build_array(${sql.join(yearEnds.map(inYear), sql`, `)})`, gates: airportGates.gates,
      forecastEnd: sql<number>`coalesce(max(${forecasts.passengers}), 0)`.mapWith(Number),
    })
    .from(airportMonths)
    .innerJoin(airports, eq(airportMonths.airportId, airports.id))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .leftJoin(airportGates, eq(airportGates.airportId, airports.id))
    .leftJoin(forecasts, and(eq(forecasts.airportId, airports.id), eq(forecasts.year, airportSettings.forecast.toYear)))
    .where(and(eq(airports.countryCode, 'US'), gt(airportMonths.month, firstYearStart), lte(airportMonths.month, trafficEnd)))
    .groupBy(airports.id, states.region, airportGates.gates);
}, 'airport-traffic', [airportMonths, airports, states, forecasts, airportGates]);

export const findTrafficMonths = dbCache((airportIds: number[], firstYear: number, lastYear: number): Promise<TrafficMonth[]> => {
  return db
    .select()
    .from(airportMonths)
    .where(and(inArray(airportMonths.airportId, airportIds), between(airportMonths.month, `${firstYear}-01-01`, `${lastYear}-12-31`)));
}, 'traffic-months', [airportMonths]);

export async function fetchNewTrafficMonths(airportIds: number[], after: string): Promise<TrafficMonth[]> {
  const query = new URLSearchParams({
    $select: 'origin_airport_id,reporting_month,total_departures,total_passengers,total_seats,outbound_international_1',
    $where: `origin_airport_id in (${airportIds.map((id) => `'${id}'`)}) and reporting_month > '${after}T00:00:00'`, $limit: String(airportSettings.trafficLookup.maxRows),
  });
  const { requestTimeoutMs, maxAttempts, cacheSeconds } = airportSettings.trafficLookup;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${AIRPORT_TRAFFIC_API}?${query}`, { next: { revalidate: cacheSeconds }, signal: AbortSignal.timeout(requestTimeoutMs) });
    if (response.ok) return trafficApiRows.parse(await response.json());
    if (attempt === maxAttempts) throw new Error(`The airport traffic API answered ${response.status}`);
  }
}

const inYearTo = (until: string) => and(gt(routeMonths.month, sql`(${until}::date - interval '1 year')::date`), lte(routeMonths.month, until));
const flights = (when?: SQL) => sql<number>`coalesce(sum(${routeMonths.departures})${when ? sql` filter (where ${when})` : sql``}, 0)`.mapWith(Number);

export const countLongHaul = dbCache((airportIds: number[], miles: number, margin: number, until: string): Promise<FlightShare[]> => {
  return db
    .select({
      airportId: routeMonths.originId, cargoOnly: routeMonths.cargoOnly, flights: flights(), longHaul: flights(gte(routeMonths.miles, miles)),
      ifShorter: flights(gte(routeMonths.miles, miles - margin)), ifLonger: flights(gte(routeMonths.miles, miles + margin)),
    })
    .from(routeMonths)
    .where(and(inArray(routeMonths.originId, airportIds), inYearTo(until)))
    .groupBy(routeMonths.originId, routeMonths.cargoOnly);
}, 'long-haul-counts', [routeMonths]);

export const findLongHaulRoutes = dbCache((airportIds: number[], miles: number, until: string): Promise<LongHaulRoute[]> => {
  const total = sum(routeMonths.departures).mapWith(Number);
  return db
    .select({ airportId: routeMonths.originId, code: airports.code, city: airports.city, cargoOnly: routeMonths.cargoOnly, miles: routeMonths.miles, flights: total })
    .from(routeMonths)
    .innerJoin(airports, eq(routeMonths.destinationId, airports.id))
    .where(and(inArray(routeMonths.originId, airportIds), gte(routeMonths.miles, miles), inYearTo(until)))
    .groupBy(routeMonths.originId, airports.code, airports.city, routeMonths.cargoOnly, routeMonths.miles)
    .orderBy(desc(total));
}, 'long-haul-routes', [routeMonths, airports]);

export const findRouteMonths = dbCache((airportId: number, until: string): Promise<RouteMonthFigures[]> => {
  return db
    .select({ code: airports.code, city: airports.city, passengers: routeMonths.passengers, seats: routeMonths.seats, departures: routeMonths.departures })
    .from(routeMonths)
    .innerJoin(airports, eq(routeMonths.destinationId, airports.id))
    .where(and(eq(routeMonths.originId, airportId), eq(routeMonths.cargoOnly, false), inYearTo(until)));
}, 'route-months', [routeMonths, airports]);

export const findDelays = dbCache(async (until: string) => {
  const monthly = db
    .select({
      airportId: airportHours.airportId, month: airportHours.month, departures: sum(airportHours.departures).as('month_departures'), late: sum(airportHours.lateDepartures).as('month_late'),
      taxi: sum(airportHours.taxiOutMinutes).as('month_taxi'), arrivals: sum(airportHours.arrivals).as('month_arrivals'), airTraffic: sum(airportHours.airTrafficDelayMinutes).as('month_air_traffic'),
    })
    .from(airportHours)
    .where(and(gt(airportHours.month, sql`(${until}::date - interval '1 year')::date`), lte(airportHours.month, until)))
    .groupBy(airportHours.airportId, airportHours.month)
    .as('monthly');

  return db
    .select({
      airportId: monthly.airportId, departures: sum(monthly.departures).mapWith(Number), late: sum(monthly.late).mapWith(Number), arrivals: sum(monthly.arrivals).mapWith(Number),
      airTraffic: sum(monthly.airTraffic).mapWith(Number), extraTaxi: sql<number>`sum(${monthly.taxi} - ${quietTaxi.minutes} * ${monthly.departures})`.mapWith(Number),
    })
    .from(monthly)
    .innerJoin(quietTaxi, and(eq(quietTaxi.airportId, monthly.airportId), eq(quietTaxi.month, monthly.month)))
    .groupBy(monthly.airportId);
}, 'delays', [airportHours, quietTaxi]);

export const forgetTables = (tableNames: string[]) => revalidateDbCache(tableNames);
