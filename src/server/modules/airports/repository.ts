import 'server-only';
import { and, eq, gt, inArray, isNotNull, sql } from 'drizzle-orm';
import type { Airport } from '@/common/types/ranking';
import { db } from '@/server/db';
import { airportGates, airports, airportTraffic, q2Congestion, q3LongFlights, states } from './tables';
import type { CongestionRow, LongFlightRoute, TrafficMonth } from './types';

export const findStatesWithRegion = () => db.select({ code: states.code, region: sql<string>`${states.region}` }).from(states).where(isNotNull(states.region)).orderBy(states.region, states.code);

export const findAirports = (region: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(states.region, region), eq(airports.closed, false))).orderBy(airports.code);

export const findTraffic = (codes: string[], years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(and(inArray(airportTraffic.airportCode, codes), gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`)));

export const findAirport = (code: string) =>
  db.select({ code: airports.code, city: airports.city }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(airports.code, code), isNotNull(states.region), eq(airports.closed, false)));

export const findCities = (codes: string[]) => db.select({ code: airports.code, city: airports.city }).from(airports).where(and(inArray(airports.code, codes), eq(airports.closed, false)));

export const findLongFlightRoutes = (code: string): Promise<LongFlightRoute[]> => db.select().from(q3LongFlights).where(eq(q3LongFlights.airportCode, code));

export const findLongFlightPeriod = () => db.select({ firstMonth: sql<string>`min(${q3LongFlights.firstMonth})::text`, newestMonth: sql<string>`max(${q3LongFlights.newestMonth})::text` }).from(q3LongFlights);

export const findCongestion = (codes: string[]): Promise<CongestionRow[]> => db.select().from(q2Congestion).where(inArray(q2Congestion.airportCode, codes));
