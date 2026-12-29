import 'server-only';
import { and, eq, gt, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import type { Airport } from '@/common/types/ranking';
import { db } from '@/server/db';
import { airportGates, airports, airportTraffic, airportCongestion, routeAnnualTotals, routeMonthlyPassengers, states } from './tables';
import type { AirportPlace, AirportTotal, CongestionRow, FillLevel, LongFlightRoute, RouteMonth, TrafficMonth } from './types';

export const findStatesWithRegion = () => db.select({ code: states.code, region: sql<string>`${states.region}` }).from(states).where(isNotNull(states.region)).orderBy(states.region, states.code);

export const findAirports = (region: string): Promise<Airport[]> =>
  db.select({ code: airports.code, city: airports.city, gates: airportGates.gates }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(states.region, region), eq(airports.closed, false))).orderBy(airports.code);

export const findTraffic = (codes: string[], years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(and(inArray(airportTraffic.airportCode, codes), gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`)));

export const findTrafficPeriod = (years: number) =>
  db.select({ firstMonth: sql<string | null>`min(${airportTraffic.month})::text`, newestMonth: sql<string | null>`max(${airportTraffic.month})::text` }).from(airportTraffic)
    .where(gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`));

export const findDelayPeriod = () => db.select({ firstMonth: sql<string | null>`min(${airportCongestion.firstMonth})::text`, newestMonth: sql<string | null>`max(${airportCongestion.newestMonth})::text` }).from(airportCongestion);

export const findAirport = (code: string) =>
  db.select({ code: airports.code, city: airports.city }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(airports.code, code), isNotNull(states.region), eq(airports.closed, false)));

export const findCities = (codes: string[]) => db.select({ code: airports.code, city: airports.city }).from(airports).where(and(inArray(airports.code, codes), eq(airports.closed, false)));

export const findLongFlightRoutes = (code: string): Promise<LongFlightRoute[]> => db.select().from(routeAnnualTotals).where(eq(routeAnnualTotals.airportCode, code));

export const findLongFlightPeriod = () => db.select({ firstMonth: sql<string>`min(${routeAnnualTotals.firstMonth})::text`, newestMonth: sql<string>`max(${routeAnnualTotals.newestMonth})::text` }).from(routeAnnualTotals);

export const findCongestion = (codes: string[]): Promise<CongestionRow[]> => db.select().from(airportCongestion).where(inArray(airportCongestion.airportCode, codes));

export const findAllCongestion = (): Promise<CongestionRow[]> => db.select().from(airportCongestion);

export const findAirportPlaces = (): Promise<AirportPlace[]> =>
  db.select({ code: airports.code, city: airports.city, latitude: airports.latitude, longitude: airports.longitude }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(isNotNull(states.region), eq(airports.closed, false)));

export const findRouteMonths = (code: string, minFlights: number): Promise<RouteMonth[]> =>
  db.select().from(routeMonthlyPassengers).where(and(eq(routeMonthlyPassengers.airportCode, code), gte(routeMonthlyPassengers.flights, minFlights)));

export const findRouteMonthPeriod = () => db.select({ firstMonth: sql<string | null>`min(${routeMonthlyPassengers.month})::text`, newestMonth: sql<string | null>`max(${routeMonthlyPassengers.month})::text` }).from(routeMonthlyPassengers);

const passengerSum = sql<number>`sum(${routeMonthlyPassengers.passengers})::integer`;
const seatSum = sql<number>`sum(${routeMonthlyPassengers.seats})::integer`;

export const findAirportTotals = (minFlights: number): Promise<AirportTotal[]> =>
  db.select({ code: routeMonthlyPassengers.airportCode, passengers: passengerSum, seats: seatSum }).from(routeMonthlyPassengers)
    .where(gte(routeMonthlyPassengers.flights, minFlights)).groupBy(routeMonthlyPassengers.airportCode);

export const findFillLevels = (codes: string[], minFlights: number): Promise<FillLevel[]> => {
  const fillPercent = sql<number>`${routeMonthlyPassengers.passengers} * 100 / ${routeMonthlyPassengers.seats}`;
  return db.select({ code: routeMonthlyPassengers.airportCode, passengers: passengerSum, seats: seatSum }).from(routeMonthlyPassengers)
    .where(and(inArray(routeMonthlyPassengers.airportCode, codes), gte(routeMonthlyPassengers.flights, minFlights))).groupBy(routeMonthlyPassengers.airportCode, fillPercent);
};
