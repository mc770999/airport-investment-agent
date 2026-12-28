import { bigint, boolean, date, integer, json, pgTable, primaryKey, smallint, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { AirportMessage } from '@/common/types/airport-message';
import type { Visibility } from '@/common/types/conversation';

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  createdAt,
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
});

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  visibility: text('visibility').$type<Visibility>().notNull().default('private'),
  createdAt,
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable(
  'messages',
  {
    conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    position: bigint('position', { mode: 'number' }).generatedAlwaysAsIdentity(),
    role: text('role').$type<'user' | 'assistant'>().notNull(),
    parts: json('parts').$type<AirportMessage['parts']>().notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.conversationId, table.id] })],
);

export const countries = pgTable('countries', { code: text('code').primaryKey(), name: text('name').notNull() });

export const regions = pgTable('regions', { name: text('name').primaryKey() });

export const states = pgTable('states', { code: text('code').primaryKey(), name: text('name').notNull(), region: text('region') });

export const cityAreas = pgTable('city_areas', { id: integer('id').primaryKey(), name: text('name').notNull() });

export const airports = pgTable('airports', {
  id: integer('id').primaryKey(),
  code: text('code').notNull(),
  faaCode: text('faa_code'),
  name: text('name').notNull(),
  city: text('city').notNull(),
  cityAreaId: integer('city_area_id').notNull().references(() => cityAreas.id),
  stateCode: text('state_code').references(() => states.code),
  countryCode: text('country_code').notNull().references(() => countries.code),
  publicUse: boolean('public_use'),
  closed: boolean('closed').notNull(),
});

export const dataSources = pgTable('data_sources', { name: text('name').primaryKey(), coversUntil: date('covers_until').notNull() });

export const airportMonths = pgTable(
  'airport_months',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    month: date('month').notNull(),
    departures: integer('departures').notNull(),
    passengers: integer('passengers').notNull(),
    seats: integer('seats').notNull(),
  },
  (table) => [primaryKey({ columns: [table.airportId, table.month] })],
);

export const forecasts = pgTable(
  'forecasts',
  {
    airportId: integer('airport_id').notNull().references(() => airports.id),
    year: integer('year').notNull(),
    passengers: integer('passengers').notNull(),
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
