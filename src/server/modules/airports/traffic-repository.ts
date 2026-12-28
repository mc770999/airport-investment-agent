import { and, eq, gt, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/server/db';
import { airportMonths, airports, dataSources, forecasts } from '@/server/db/tables';
import type { AirportTraffic } from './types';

export const FORECAST_YEARS = { from: 2025, to: 2035 };

export async function findTrafficEnd() {
  const [source] = await db.select({ coversUntil: dataSources.coversUntil }).from(dataSources).where(eq(dataSources.name, 'airport_traffic'));
  if (!source) throw new Error('The airport traffic has not been loaded');
  return source.coversUntil;
}

export async function findAirportTraffic(trafficEnd: string): Promise<AirportTraffic[]> {
  const start = alias(forecasts, 'forecast_start');
  const end = alias(forecasts, 'forecast_end');
  const yearStart = sql`(${trafficEnd}::date - interval '1 year')::date`;
  const twoYearsStart = sql`(${trafficEnd}::date - interval '2 years')::date`;
  const thisYear = gt(airportMonths.month, yearStart);
  const total = (column: typeof airportMonths.passengers | typeof airportMonths.seats, when: ReturnType<typeof gt>) => sql<number>`coalesce(sum(${column}) filter (where ${when}), 0)`.mapWith(Number);

  return db
    .select({
      code: airports.code, name: airports.name, city: airports.city, state: airports.stateCode,
      passengers: total(airportMonths.passengers, thisYear), seats: total(airportMonths.seats, thisYear), previousPassengers: total(airportMonths.passengers, sql`not ${thisYear}`),
      forecastStart: sql<number>`coalesce(max(${start.passengers}), 0)`.mapWith(Number), forecastEnd: sql<number>`coalesce(max(${end.passengers}), 0)`.mapWith(Number),
    })
    .from(airportMonths)
    .innerJoin(airports, eq(airportMonths.airportId, airports.id))
    .leftJoin(start, and(eq(start.airportId, airports.id), eq(start.year, FORECAST_YEARS.from)))
    .leftJoin(end, and(eq(end.airportId, airports.id), eq(end.year, FORECAST_YEARS.to)))
    .where(and(eq(airports.countryCode, 'US'), gt(airportMonths.month, twoYearsStart)))
    .groupBy(airports.id);
}
