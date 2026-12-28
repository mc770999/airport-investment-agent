import 'server-only';
import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import type { Airport } from '@/common/schemas/ranking-schema';
import { db } from '@/server/db';
import { airportGates, airports, airportTraffic, states } from './tables';
import type { TrafficMonth } from './types';

export const findAirports = (region: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(states.region, region), eq(airports.closed, false))).orderBy(airports.code);

export const findTraffic = (codes: string[], years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(and(inArray(airportTraffic.airportCode, codes), gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`)));
