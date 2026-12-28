import { and, eq, gt, lte, sql, sum } from 'drizzle-orm';
import { db } from '@/server/db';
import { dbCache } from '@/server/db/cache';
import { airportHours, quietTaxi } from '@/server/db/tables';

export const findDelays = dbCache('delays', async (until: string) => {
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
});
