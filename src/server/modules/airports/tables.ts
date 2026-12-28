import { boolean, date, doublePrecision, index, integer, pgMaterializedView, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

export const countries = pgTable('countries', { code: text('code').primaryKey(), name: text('name').notNull() });

export const regions = pgTable('regions', { name: text('name').primaryKey() });

export const states = pgTable(
  'states',
  { code: text('code').primaryKey(), name: text('name').notNull(), region: text('region').references(() => regions.name) },
  (table) => [index('states_by_region').on(table.region)],
);

export const cityAreas = pgTable('city_areas', { id: integer('id').primaryKey(), name: text('name').notNull() });

export const airports = pgTable(
  'airports',
  {
    id: integer('id').primaryKey(),
    code: text('code').notNull(),
    faaCode: text('faa_code'),
    name: text('name').notNull(),
    city: text('city').notNull(),
    cityAreaId: integer('city_area_id').notNull().references(() => cityAreas.id),
    stateCode: text('state_code').references(() => states.code),
    countryCode: text('country_code').notNull().references(() => countries.code),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    publicUse: boolean('public_use'),
    closed: boolean('closed').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('airports_by_code').on(table.code),
    index('airports_by_faa_code').on(table.faaCode),
    index('airports_by_state').on(table.stateCode),
    index('airports_by_city_area').on(table.cityAreaId),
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
