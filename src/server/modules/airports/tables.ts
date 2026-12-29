import { boolean, date, doublePrecision, index, integer, pgMaterializedView, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import type { FlightType } from '../../../common/types/long-flight';

export const countries = pgTable('countries', { code: text('code').primaryKey(), name: text('name').notNull() });

export const regions = pgTable('regions', { name: text('name').primaryKey() });

export const states = pgTable(
  'states',
  { code: text('code').primaryKey(), name: text('name').notNull(), region: text('region').references(() => regions.name) },
  (table) => [index('states_by_region').on(table.region)],
);

export const airports = pgTable(
  'airports',
  {
    id: integer('id').primaryKey(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    city: text('city').notNull(),
    stateCode: text('state_code').references(() => states.code),
    countryCode: text('country_code').notNull().references(() => countries.code),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    closed: boolean('closed').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('airports_by_code').on(table.code),
    index('airports_by_state').on(table.stateCode),
    index('airports_by_country').on(table.countryCode),
  ],
);

export const airportGates = pgTable('airport_gates', {
  airportId: integer('airport_id').primaryKey().references(() => airports.id),
  gates: integer('gates').notNull(),
  sourceUrl: text('source_url').notNull(),
});

export const airportTraffic = pgTable(
  'airport_traffic',
  {
    airportCode: text('airport_code').notNull(),
    month: date('month').notNull(),
    passengers: integer('passengers').notNull(),
    seats: integer('seats').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportCode, table.month] })],
);

export const flightRoutes = pgTable(
  'flight_routes',
  {
    airportCode: text('airport_code').notNull(),
    destinationCode: text('destination_code').notNull(),
    month: date('month').notNull(),
    cargo: boolean('cargo').notNull(),
    miles: integer('miles').notNull(),
    international: boolean('international').notNull(),
    flights: integer('flights').notNull(),
    passengers: integer('passengers').notNull(),
    seats: integer('seats').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportCode, table.destinationCode, table.month, table.cargo] })],
);

export const flightDelays = pgTable(
  'flight_delays',
  {
    airportCode: text('airport_code').notNull(),
    destinationCode: text('destination_code').notNull(),
    month: date('month').notNull(),
    departures: integer('departures').notNull(),
    lateDepartures: integer('late_departures').notNull(),
    cancelled: integer('cancelled').notNull(),
    gateToTakeoffMinutes: integer('gate_to_takeoff_minutes').notNull(),
    waitingMinutes: integer('waiting_minutes').notNull(),
    arrivals: integer('arrivals').notNull(),
    airTrafficDelayMinutes: integer('air_traffic_delay_minutes').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportCode, table.destinationCode, table.month] })],
);

export const runways = pgTable(
  'runways',
  {
    airportCode: text('airport_code').notNull(),
    name: text('name').notNull(),
    lengthFeet: integer('length_feet').notNull(),
    widthFeet: integer('width_feet').notNull(),
    sourceUrl: text('source_url').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportCode, table.name] })],
);

export const airportAnnualTraffic = pgMaterializedView('airport_annual_traffic', {
  airportCode: text('airport_code').notNull(),
  months: integer('months').notNull(),
  firstMonth: date('first_month').notNull(),
  newestMonth: date('newest_month').notNull(),
  passengersByYear: integer('passengers_by_year').array().notNull(),
  seatsByYear: integer('seats_by_year').array().notNull(),
  internationalPassengers: integer('international_passengers').notNull(),
  busiestMonth: date('busiest_month').notNull(),
  busiestMonthPassengers: integer('busiest_month_passengers').notNull(),
  busiestMonthSeats: integer('busiest_month_seats').notNull(),
}).existing();

export const airportCongestion = pgMaterializedView('airport_congestion', {
  airportCode: text('airport_code').notNull(),
  firstMonth: date('first_month').notNull(),
  newestMonth: date('newest_month').notNull(),
  monthsWithDelayData: integer('months_with_delay_data').notNull(),
  measuredDepartures: integer('measured_departures'),
  lateDepartures: integer('late_departures'),
  cancelled: integer('cancelled'),
  waitingMinutes: integer('waiting_minutes'),
  arrivals: integer('arrivals'),
  airTrafficDelayMinutes: integer('air_traffic_delay_minutes'),
  takeoffs: integer('takeoffs').notNull(),
  passengerTakeoffs: integer('passenger_takeoffs').notNull(),
  runwayLengths: integer('runway_lengths').array(),
}).existing();

export const routeAnnualTotals = pgMaterializedView('route_annual_totals', {
  airportCode: text('airport_code').notNull(),
  destinationCode: text('destination_code').notNull(),
  flightType: text('flight_type').$type<FlightType>().notNull(),
  miles: integer('miles').notNull(),
  flights: integer('flights').notNull(),
  passengers: integer('passengers').notNull(),
  firstMonth: date('first_month').notNull(),
  newestMonth: date('newest_month').notNull(),
}).existing();

export const routeMonthlyPassengers = pgMaterializedView('route_monthly_passengers', {
  airportCode: text('airport_code').notNull(),
  destinationCode: text('destination_code').notNull(),
  month: date('month').notNull(),
  flights: integer('flights').notNull(),
  passengers: integer('passengers').notNull(),
  seats: integer('seats').notNull(),
}).existing();
