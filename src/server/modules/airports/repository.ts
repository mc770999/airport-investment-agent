import 'server-only';
import { and, eq, gt, gte, inArray, isNotNull, max, sql } from 'drizzle-orm';
import { TrafficApiFailedError } from '@/common/errors/errors';
import type { Airport } from '@/common/types/ranking';
import { db, withLoader } from '@/server/db';
import { airportSettings } from './config';
import { airportGates, airports, airportTraffic, q2Congestion, q3LongFlights, q4RouteMonths, states } from './tables';
import type { AirportPlace, AirportTotal, CongestionRow, FillLevel, LongFlightRoute, RouteMonth, TrafficMonth } from './types';

export const findStatesWithRegion = () => db.select({ code: states.code, region: sql<string>`${states.region}` }).from(states).where(isNotNull(states.region)).orderBy(states.region, states.code);

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

export const findAirports = (region?: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(region === undefined ? isNotNull(states.region) : eq(states.region, region), eq(airports.closed, false))).orderBy(airports.code);

export const findTraffic = (codes: string[], years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(and(inArray(airportTraffic.airportCode, codes), gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`)));

export async function findNewestMonth(): Promise<string | null> {
  const [{ newestMonth }] = await db.select({ newestMonth: max(airportTraffic.month) }).from(airportTraffic);
  return newestMonth;
}

export async function fetchTraffic(codes: string[], firstMonth: string): Promise<TrafficMonth[]> {
  const { maxRows, maxAttempts, waitMs, requestTimeoutMs } = airportSettings.trafficApi;
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_passengers,total_seats',
    $where: `origin_airport_code in (${codes.map((code) => `'${code}'`)}) and reporting_month >= '${firstMonth}T00:00:00'`,
    $limit: String(maxRows),
  });
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${TRAFFIC_API}?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(requestTimeoutMs) });
      if (!response.ok) throw new TrafficApiFailedError({ cause: response.status });
      const rows: ApiRow[] = await response.json();
      return rows.map((row) => ({ airportCode: row.origin_airport_code, month: row.reporting_month.slice(0, 10), passengers: Number(row.total_passengers), seats: Number(row.total_seats) }));
    } catch (cause) {
      if (attempt === maxAttempts) throw cause instanceof TrafficApiFailedError ? cause : new TrafficApiFailedError({ cause });
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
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

export const findAirport = (code: string) =>
  db.select({ code: airports.code, city: airports.city }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(airports.code, code), isNotNull(states.region), eq(airports.closed, false)));

export const findCities = (codes: string[]) => db.select({ code: airports.code, city: airports.city }).from(airports).where(and(inArray(airports.code, codes), eq(airports.closed, false)));

export const findLongFlightRoutes = (code: string): Promise<LongFlightRoute[]> => db.select().from(q3LongFlights).where(eq(q3LongFlights.airportCode, code));

export const findLongFlightPeriod = () => db.select({ firstMonth: sql<string>`min(${q3LongFlights.firstMonth})::text`, newestMonth: sql<string>`max(${q3LongFlights.newestMonth})::text` }).from(q3LongFlights);

export const findCongestion = (codes: string[]): Promise<CongestionRow[]> => db.select().from(q2Congestion).where(inArray(q2Congestion.airportCode, codes));

export const findAllCongestion = (): Promise<CongestionRow[]> => db.select().from(q2Congestion);

export const findAirportPlaces = (): Promise<AirportPlace[]> =>
  db.select({ code: airports.code, city: airports.city, latitude: airports.latitude, longitude: airports.longitude }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(isNotNull(states.region), eq(airports.closed, false)));

export const findRouteMonths = (code: string, minFlights: number): Promise<RouteMonth[]> =>
  db.select().from(q4RouteMonths).where(and(eq(q4RouteMonths.airportCode, code), gte(q4RouteMonths.flights, minFlights)));

export const findRouteMonthPeriod = () => db.select({ firstMonth: sql<string | null>`min(${q4RouteMonths.month})::text`, newestMonth: sql<string | null>`max(${q4RouteMonths.month})::text` }).from(q4RouteMonths);

const passengerSum = sql<number>`sum(${q4RouteMonths.passengers})::integer`;
const seatSum = sql<number>`sum(${q4RouteMonths.seats})::integer`;

export const findAirportTotals = (minFlights: number): Promise<AirportTotal[]> =>
  db.select({ code: q4RouteMonths.airportCode, passengers: passengerSum, seats: seatSum }).from(q4RouteMonths)
    .where(gte(q4RouteMonths.flights, minFlights)).groupBy(q4RouteMonths.airportCode);

export const findFillLevels = (codes: string[], minFlights: number): Promise<FillLevel[]> => {
  const fillPercent = sql<number>`${q4RouteMonths.passengers} * 100 / ${q4RouteMonths.seats}`;
  return db.select({ code: q4RouteMonths.airportCode, passengers: passengerSum, seats: seatSum }).from(q4RouteMonths)
    .where(and(inArray(q4RouteMonths.airportCode, codes), gte(q4RouteMonths.flights, minFlights))).groupBy(q4RouteMonths.airportCode, fillPercent);
};
