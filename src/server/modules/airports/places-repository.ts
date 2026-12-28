import { and, asc, count, eq, ilike, isNull, or, type SQL } from 'drizzle-orm';
import { db } from '@/server/db';
import { dbCache } from '@/server/db/cache';
import { airports, cityAreas, countries, regions, states } from '@/server/db/tables';
import type { PlaceNames } from './types';

export type PlaceFilter = { region: string } | { state: string } | { place: string };

const startsWith = (text: string) => `${text.replace(/[\\%_]/g, '\\$&')}%`;

function inPlace(filter: PlaceFilter): SQL | undefined {
  if ('region' in filter) return eq(states.region, filter.region);
  if ('state' in filter) return eq(airports.stateCode, filter.state);
  const { place } = filter;
  return or(
    eq(airports.code, place.toUpperCase()), ilike(airports.city, startsWith(place)), ilike(cityAreas.name, startsWith(place)),
    ilike(airports.name, `%${startsWith(place)}`), ilike(countries.name, startsWith(place).slice(0, -1)),
  );
}

export const findPlaceNames = dbCache('place-names', async (): Promise<PlaceNames> => {
  const [regionRows, stateRows] = await Promise.all([
    db.select().from(regions).orderBy(asc(regions.name)),
    db.selectDistinct({ code: states.code }).from(states).innerJoin(airports, eq(airports.stateCode, states.code)).where(eq(airports.countryCode, 'US')).orderBy(asc(states.code)),
  ]);
  return { regions: regionRows.map(({ name }) => name), states: stateRows.map(({ code }) => code) };
});

export async function findOpenAirports(filter: PlaceFilter, limit: number) {
  const where = and(eq(airports.closed, false), or(isNull(airports.publicUse), eq(airports.publicUse, true)), inPlace(filter));
  const rows = db
    .select({ code: airports.code, name: airports.name, city: airports.city, cityArea: cityAreas.name })
    .from(airports)
    .innerJoin(cityAreas, eq(airports.cityAreaId, cityAreas.id))
    .innerJoin(countries, eq(airports.countryCode, countries.code))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .where(where)
    .orderBy(asc(airports.city), asc(airports.name))
    .limit(limit);
  const total = db
    .select({ total: count() })
    .from(airports)
    .innerJoin(cityAreas, eq(airports.cityAreaId, cityAreas.id))
    .innerJoin(countries, eq(airports.countryCode, countries.code))
    .leftJoin(states, eq(airports.stateCode, states.code))
    .where(where);

  const [found, [{ total: matches }]] = await Promise.all([rows, total]);
  return { airports: found, total: matches };
}
