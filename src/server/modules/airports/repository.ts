import 'server-only';
import { and, eq, gt, sql } from 'drizzle-orm';
import { TrafficApiFailedError } from '@/common/errors/errors';
import { db, withLoader } from '@/server/db';
import { airportSettings } from './config';
import { airportGates, airports, airportTraffic, states } from './tables';
import type { Airport, TrafficMonth } from './types';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

export const findAirports = (region: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(states.region, region), eq(airports.closed, false))).orderBy(airports.code);

export const findTraffic = (years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`));

export async function fetchTraffic(codes: string[], firstYear: number): Promise<TrafficMonth[]> {
  const { maxRows, maxAttempts, waitMs, requestTimeoutMs } = airportSettings.trafficApi;
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_passengers,total_seats',
    $where: `origin_airport_code in (${codes.map((code) => `'${code}'`)}) and reporting_month >= '${firstYear}-01-01T00:00:00'`,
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
    loader.insert(airportTraffic).values(rows).onConflictDoUpdate({ target: [airportTraffic.airportCode, airportTraffic.month], set: { passengers: sql`excluded.passengers`, seats: sql`excluded.seats` } }),
  );
