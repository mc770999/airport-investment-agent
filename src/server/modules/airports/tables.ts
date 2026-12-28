import { boolean, date, integer, pgMaterializedView, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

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

export const routeTraffic = pgTable(
  'route_traffic',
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

export const q1Expansion = pgMaterializedView('q1_expansion', {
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
