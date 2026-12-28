import { date, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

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
