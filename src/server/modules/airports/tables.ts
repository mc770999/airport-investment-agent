import { boolean, date, doublePrecision, index, integer, pgTable, primaryKey, smallint, text, timestamp } from 'drizzle-orm/pg-core';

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

export const dataSources = pgTable('data_sources', {
  name: text('name').primaryKey(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  coversUntil: date('covers_until').notNull(),
  loadedAt: timestamp('loaded_at', { withTimezone: true }).notNull().defaultNow(),
});

export const airportMonths = pgTable(
  'airport_months',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    month: date('month').notNull(),
    departures: integer('departures').notNull(),
    passengers: integer('passengers').notNull(),
    seats: integer('seats').notNull(),
    internationalPassengers: integer('international_passengers').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportId, table.month] }), index('airport_months_by_month').on(table.month)],
);

export const airportGates = pgTable('airport_gates', {
  airportId: integer('airport_id').primaryKey().references(() => airports.id),
  gates: integer('gates').notNull(),
  sourceUrl: text('source_url').notNull(),
});

export const forecasts = pgTable(
  'forecasts',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    year: integer('year').notNull(),
    passengers: integer('passengers').notNull(),
    isForecast: boolean('is_forecast').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportId, table.year] })],
);

export const routeMonths = pgTable(
  'route_months',
  {
    originId: integer('origin_id').notNull().references(() => airports.id),
    destinationId: integer('destination_id').notNull().references(() => airports.id),
    month: date('month').notNull(),
    cargoOnly: boolean('cargo_only').notNull(),
    miles: integer('miles').notNull(),
    departures: integer('departures').notNull(),
    passengers: integer('passengers').notNull(),
    seats: integer('seats').notNull(),
  },
  (table) => [primaryKey({ columns: [table.originId, table.month, table.destinationId, table.cargoOnly] })],
);

export const airportHours = pgTable(
  'airport_hours',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    month: date('month').notNull(),
    hour: smallint('hour').notNull(),
    departures: integer('departures').notNull(),
    lateDepartures: integer('late_departures').notNull(),
    taxiOutMinutes: integer('taxi_out_minutes').notNull(),
    cancelled: integer('cancelled').notNull(),
    arrivals: integer('arrivals').notNull(),
    airTrafficDelayMinutes: integer('air_traffic_delay_minutes').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportId, table.month, table.hour] })],
);

export const quietTaxi = pgTable(
  'quiet_taxi',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    month: date('month').notNull(),
    minutes: integer('minutes').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportId, table.month] })],
);
