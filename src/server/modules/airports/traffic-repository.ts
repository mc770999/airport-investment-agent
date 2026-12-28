import { and, asc, eq, gt, inArray, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/server/db';
import { dbCache } from '@/server/db/cache';
import { airportMonths, airports, dataSources, forecasts, states } from '@/server/db/tables';
import { airportSettings } from './config';
import type { AirportTraffic } from './types';

type DataSource = 'airport_traffic' | 'route_traffic' | 'on_time';

export const findDataEnd = dbCache('data-end', async (names: DataSource[]) => {
  const sources = await db.select({ coversUntil: dataSources.coversUntil }).from(dataSources).where(inArray(dataSources.name, names)).orderBy(asc(dataSources.coversUntil));
  if (sources.length < names.length) throw new Error(`Not all of this data has been loaded: ${names}`);
  return sources[0].coversUntil;
});

export const findAirportTraffic = dbCache('airport-traffic', async (trafficEnd: string): Promise<AirportTraffic[]> => {
  const start = alias(forecasts, 'forecast_start');
  const end = alias(forecasts, 'forecast_end');
  const yearStart = sql`(${trafficEnd}::date - interval '1 year')::date`;
  const twoYearsStart = sql`(${trafficEnd}::date - interval '2 years')::date`;
  const thisYear = gt(airportMonths.month, yearStart);
  const total = (column: typeof airportMonths.passengers | typeof airportMonths.seats | typeof airportMonths.departures, when: ReturnType<typeof gt>) => sql<number>`coalesce(sum(${column}) filter (where ${when}), 0)`.mapWith(Number);

  return db
    .select({
      id: airports.id, cityAreaId: airports.cityAreaId, flights: total(airportMonths.departures, thisYear),
      code: airports.code, name: airports.name, city: airports.city, region: states.region,
      passengers: total(airportMonths.passengers, thisYear), seats: total(airportMonths.seats, thisYear), previousPassengers: total(airportMonths.passengers, sql`not ${thisYear}`),
      forecastStart: sql<number>`coalesce(max(${start.passengers}), 0)`.mapWith(Number), forecastEnd: sql<number>`coalesce(max(${end.passengers}), 0)`.mapWith(Number),
    })
    .from(airportMonths)
    .innerJoin(airports, eq(airportMonths.airportId, airports.id))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .leftJoin(start, and(eq(start.airportId, airports.id), eq(start.year, airportSettings.forecast.fromYear)))
    .leftJoin(end, and(eq(end.airportId, airports.id), eq(end.year, airportSettings.forecast.toYear)))
    .where(and(eq(airports.countryCode, 'US'), gt(airportMonths.month, twoYearsStart), lte(airportMonths.month, trafficEnd)))
    .groupBy(airports.id, states.region);
});
