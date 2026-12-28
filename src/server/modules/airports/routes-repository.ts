import { and, desc, eq, gt, gte, inArray, lte, type SQL, sql, sum } from 'drizzle-orm';
import { db } from '@/server/db';
import { dbCache } from '@/server/db/cache';
import { airports, routeMonths } from '@/server/db/tables';
import type { FlightShare, LongHaulRoute, RouteMonthFigures } from './types';

const inYearTo = (until: string) => and(gt(routeMonths.month, sql`(${until}::date - interval '1 year')::date`), lte(routeMonths.month, until));
const flights = (when?: SQL) => sql<number>`coalesce(sum(${routeMonths.departures})${when ? sql` filter (where ${when})` : sql``}, 0)`.mapWith(Number);

export const countLongHaul = dbCache('long-haul-counts', (airportIds: number[], miles: number, margin: number, until: string): Promise<FlightShare[]> => {
  return db
    .select({
      airportId: routeMonths.originId, cargoOnly: routeMonths.cargoOnly, flights: flights(), longHaul: flights(gte(routeMonths.miles, miles)),
      ifShorter: flights(gte(routeMonths.miles, miles - margin)), ifLonger: flights(gte(routeMonths.miles, miles + margin)),
    })
    .from(routeMonths)
    .where(and(inArray(routeMonths.originId, airportIds), inYearTo(until)))
    .groupBy(routeMonths.originId, routeMonths.cargoOnly);
});

export const findLongHaulRoutes = dbCache('long-haul-routes', (airportIds: number[], miles: number, until: string): Promise<LongHaulRoute[]> => {
  const total = sum(routeMonths.departures).mapWith(Number);
  return db
    .select({ airportId: routeMonths.originId, code: airports.code, city: airports.city, cargoOnly: routeMonths.cargoOnly, miles: routeMonths.miles, flights: total })
    .from(routeMonths)
    .innerJoin(airports, eq(routeMonths.destinationId, airports.id))
    .where(and(inArray(routeMonths.originId, airportIds), gte(routeMonths.miles, miles), inYearTo(until)))
    .groupBy(routeMonths.originId, airports.code, airports.city, routeMonths.cargoOnly, routeMonths.miles)
    .orderBy(desc(total));
});

export const findRouteMonths = dbCache('route-months', (airportId: number, until: string): Promise<RouteMonthFigures[]> => {
  return db
    .select({ code: airports.code, city: airports.city, passengers: routeMonths.passengers, seats: routeMonths.seats, departures: routeMonths.departures })
    .from(routeMonths)
    .innerJoin(airports, eq(routeMonths.destinationId, airports.id))
    .where(and(eq(routeMonths.originId, airportId), eq(routeMonths.cargoOnly, false), inYearTo(until)));
});
