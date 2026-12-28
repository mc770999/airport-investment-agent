import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { AIRPORTS } from '../src/server/modules/airports/constants.ts';
import { q1Expansion, routeTraffic } from '../src/server/modules/airports/tables.ts';
import { fetchAirportMonths } from './lib/airport-api.ts';
import { compareTraffic } from './lib/compare-traffic.ts';
import { routeSettings } from './lib/config.ts';
import { downloadRouteFile, readRoutes, type RouteMonth } from './lib/route-file.ts';

const url = process.env.DATABASE_LOADER_URL;
if (!url) throw new Error('DATABASE_LOADER_URL is missing');

const { loadedYears, otherAirports } = routeSettings.traffic;
const airports = new Set<string>([...AIRPORTS.map(({ code }) => code), ...otherAirports]);
const firstYear = new Date().getFullYear() - loadedYears + 1;

const airportMonths = await fetchAirportMonths(airports, firstYear);
const routes: RouteMonth[] = [];
for (let year = firstYear; year < firstYear + loadedYears; year++) {
  routes.push(...readRoutes(await downloadRouteFile(year), airports));
  console.log(`${year}: route file received`);
}

const { kept, newestApiMonth, missing, differences, compared } = compareTraffic(routes, airportMonths);
console.log(`${compared} airport months compared, until ${newestApiMonth}. Newer months in the route file are left out`);
console.table(differences);
if (kept.length === 0 || missing.length > 0) throw new Error(`Nothing was saved. ${missing.join(', ') || 'There are no routes'}`);

const sql = postgres(url, { prepare: false, max: 1 });
await drizzle(sql).transaction(async (save) => {
  await save.delete(routeTraffic);
  for (let start = 0; start < kept.length; start += routeSettings.database.rowsPerInsert) await save.insert(routeTraffic).values(kept.slice(start, start + routeSettings.database.rowsPerInsert));
  await save.refreshMaterializedView(q1Expansion);
});
await sql.end();
console.log(`${kept.length} rows saved for ${airports.size} airports`);
