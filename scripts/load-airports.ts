import { sql } from 'drizzle-orm';
import { airports, cityAreas, countries, states } from '../src/server/modules/airports/tables.ts';
import { fetchAirportList } from './lib/airport-list.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, inParts } from './lib/database.ts';

const list = await fetchAirportList();
if (list.airports.length < loadSettings.airports.minReceivedAirports) throw new Error(`Only ${list.airports.length} airports received, so nothing was saved`);

const db = connectLoader();
const name = sql`excluded.name`;
await db.transaction(async (save) => {
  await save.insert(countries).values(list.countries).onConflictDoUpdate({ target: countries.code, set: { name } });
  await save.insert(states).values(list.states).onConflictDoUpdate({ target: states.code, set: { name } });
  await inParts(list.cityAreas, (part) => save.insert(cityAreas).values(part).onConflictDoUpdate({ target: cityAreas.id, set: { name } }));
  await inParts(list.airports, (part) =>
    save.insert(airports).values(part).onConflictDoUpdate({
      target: airports.id,
      set: {
        name, code: sql`excluded.code`, city: sql`excluded.city`, cityAreaId: sql`excluded.city_area_id`, stateCode: sql`excluded.state_code`, countryCode: sql`excluded.country_code`,
        latitude: sql`excluded.latitude`, longitude: sql`excluded.longitude`, closed: sql`excluded.closed`, updatedAt: sql`now()`,
      },
    }),
  );
});
await db.$client.end();
console.log(`${list.airports.length} airports saved`);
