import 'server-only';
import { and, eq, getViewSelectedFields, gt, gte, inArray, isNotNull, max, ne, sql, type SQLWrapper } from 'drizzle-orm';
import { db, withLoader } from '@/server/db';
import { airportSettings } from './config';
import { airportCongestion, airportGates, airports, airportTraffic, routeAnnualTotals, routeMonthlyPassengers, states } from './tables';
import type { CongestionData, DataPeriodsData, ExpansionData, LongFlightData, TrafficLoadData, TrafficMonth, UnmetDemandData } from './types';

export const findStatesWithRegion = () => db.select({ code: states.code, region: sql<string>`${states.region}` }).from(states).where(isNotNull(states.region)).orderBy(states.region, states.code);

// The airports we answer about are open, in a region, and have a known gate count.
const stateOfAirport = eq(states.code, airports.stateCode);
const gatesOfAirport = eq(airportGates.airportId, airports.id);
const isScored = and(isNotNull(states.region), eq(airports.closed, false));

const findScoredAirport = async (code: string) => {
  const [airport] = await db.select({ code: airports.code, city: airports.city }).from(airports).innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport)
    .where(and(eq(airports.code, code), isScored));
  return airport;
};

export async function findTrafficLoadData(): Promise<TrafficLoadData> {
  const [found, [{ newestSaved }]] = await Promise.all([
    db.select({ code: airports.code }).from(airports).innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport).where(isScored).orderBy(airports.code),
    db.select({ newestSaved: max(airportTraffic.month) }).from(airportTraffic),
  ]);
  return { codes: found.map(({ code }) => code), newestSaved };
}

export const saveTraffic = (rows: TrafficMonth[]) =>
  withLoader((loader) =>
    loader.transaction(async (save) => {
      for (let start = 0; start < rows.length; start += airportSettings.traffic.rowsPerInsert) {
        await save.insert(airportTraffic).values(rows.slice(start, start + airportSettings.traffic.rowsPerInsert))
          .onConflictDoUpdate({ target: [airportTraffic.airportCode, airportTraffic.month], set: { passengers: sql`excluded.passengers`, seats: sql`excluded.seats` } });
      }
    }),
  );

const findCities = async (codes: SQLWrapper) => {
  const found = await db.select({ code: airports.code, city: airports.city }).from(airports).where(and(inArray(airports.code, codes), eq(airports.closed, false)));
  return new Map(found.map(({ code, city }) => [code, city]));
};

const isRecent = (years: number) => gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`);

export async function findExpansionData(region: string, years: number): Promise<ExpansionData> {
  const inRegion = and(eq(states.region, region), eq(airports.closed, false));
  const codes = db.select({ code: airports.code }).from(airports).innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport).where(inRegion);
  const [found, traffic] = await Promise.all([
    db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports).innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport)
      .where(inRegion).orderBy(airports.code),
    db.select().from(airportTraffic).where(and(inArray(airportTraffic.airportCode, codes), isRecent(years))),
  ]);
  return { airports: found, traffic };
}

export const findCongestionData = (codes: string[]): Promise<CongestionData> =>
  db.select({ code: airports.code, city: airports.city, congestion: getViewSelectedFields(airportCongestion) }).from(airports)
    .innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport).leftJoin(airportCongestion, eq(airportCongestion.airportCode, airports.code))
    .where(and(inArray(airports.code, codes), isScored));

export async function findLongFlightData(code: string): Promise<LongFlightData> {
  const fromAirport = eq(routeAnnualTotals.airportCode, code);
  const [airport, routes, [period], cities] = await Promise.all([
    findScoredAirport(code),
    db.select().from(routeAnnualTotals).where(fromAirport),
    db.select({ firstMonth: sql<string>`min(${routeAnnualTotals.firstMonth})::text`, newestMonth: sql<string>`max(${routeAnnualTotals.newestMonth})::text` }).from(routeAnnualTotals),
    findCities(db.select({ code: routeAnnualTotals.destinationCode }).from(routeAnnualTotals).where(fromAirport)),
  ]);
  return { airport, routes, period, cities };
}

const passengerSum = sql<number>`sum(${routeMonthlyPassengers.passengers})::integer`;
const seatSum = sql<number>`sum(${routeMonthlyPassengers.seats})::integer`;

export async function findUnmetDemandData(code: string, { minMonthlyFlights, minLargeAirportPassengers }: { minMonthlyFlights: number; minLargeAirportPassengers: number }): Promise<UnmetDemandData> {
  const busy = gte(routeMonthlyPassengers.flights, minMonthlyFlights);
  const busyFromAirport = and(eq(routeMonthlyPassengers.airportCode, code), busy);
  const largeAirports = db.select({ code: routeMonthlyPassengers.airportCode }).from(routeMonthlyPassengers).where(busy)
    .groupBy(routeMonthlyPassengers.airportCode).having(gte(passengerSum, minLargeAirportPassengers));
  const fillPercent = sql<number>`${routeMonthlyPassengers.passengers} * 100 / ${routeMonthlyPassengers.seats}`;

  const [airport, months, [period], totals, places, congestion, largeAirportLevels, cities] = await Promise.all([
    findScoredAirport(code),
    db.select().from(routeMonthlyPassengers).where(busyFromAirport),
    db.select({ firstMonth: sql<string | null>`min(${routeMonthlyPassengers.month})::text`, newestMonth: sql<string | null>`max(${routeMonthlyPassengers.month})::text` }).from(routeMonthlyPassengers),
    db.select({ code: routeMonthlyPassengers.airportCode, passengers: passengerSum, seats: seatSum }).from(routeMonthlyPassengers).where(busy).groupBy(routeMonthlyPassengers.airportCode),
    db.select({ code: airports.code, city: airports.city, latitude: airports.latitude, longitude: airports.longitude }).from(airports)
      .innerJoin(states, stateOfAirport).innerJoin(airportGates, gatesOfAirport).where(isScored),
    db.select().from(airportCongestion),
    db.select({ code: routeMonthlyPassengers.airportCode, passengers: passengerSum, seats: seatSum }).from(routeMonthlyPassengers)
      .where(and(busy, ne(routeMonthlyPassengers.airportCode, code), inArray(routeMonthlyPassengers.airportCode, largeAirports)))
      .groupBy(routeMonthlyPassengers.airportCode, fillPercent),
    findCities(db.select({ code: routeMonthlyPassengers.destinationCode }).from(routeMonthlyPassengers).where(busyFromAirport)),
  ]);
  return { airport, months, period, totals, places, congestion, largeAirportLevels, cities };
}

export async function findDataPeriods(trafficYears: number): Promise<DataPeriodsData> {
  const [[traffic], [routes], [delays]] = await Promise.all([
    db.select({ firstMonth: sql<string | null>`min(${airportTraffic.month})::text`, newestMonth: sql<string | null>`max(${airportTraffic.month})::text` }).from(airportTraffic).where(isRecent(trafficYears)),
    db.select({ firstMonth: sql<string | null>`min(${routeMonthlyPassengers.month})::text`, newestMonth: sql<string | null>`max(${routeMonthlyPassengers.month})::text` }).from(routeMonthlyPassengers),
    db.select({ firstMonth: sql<string | null>`min(${airportCongestion.firstMonth})::text`, newestMonth: sql<string | null>`max(${airportCongestion.newestMonth})::text` }).from(airportCongestion),
  ]);
  return { traffic, routes, delays };
}
