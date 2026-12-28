import 'server-only';
import { and, eq, gt, inArray, isNotNull, max, sql } from 'drizzle-orm';
import { TrafficApiFailedError } from '@/common/errors/errors';
import type { Airport } from '@/common/schemas/ranking-schema';
import { db, withLoader } from '@/server/db';
import { airportSettings } from './config';
import { airportGates, airports, airportTraffic, states } from './tables';
import type { TrafficMonth } from './types';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

export const findAirports = (region?: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(region ? eq(states.region, region) : isNotNull(states.region), eq(airports.closed, false))).orderBy(airports.code);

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
