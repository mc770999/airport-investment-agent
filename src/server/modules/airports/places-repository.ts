import { and, asc, count, eq, ilike, isNull, or, type SQL } from 'drizzle-orm';
import type { Region } from '@/common/data/regions';
import { db } from '@/server/db';
import { airports, cityAreas, countries, states } from '@/server/db/tables';

export type PlaceFilter = { region: Region } | { state: string } | { place: string };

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
