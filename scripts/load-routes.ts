import { q1Expansion, flightRoutes } from '../src/server/modules/airports/tables.ts';
import { fetchAirportMonths } from './lib/airport-api.ts';
import { compareTraffic } from './lib/compare-traffic.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, findScoredCodes, inParts } from './lib/database.ts';
import { downloadRouteFile, readRoutes, type RouteMonth } from './lib/route-file.ts';

const { loadedYears, otherAirports } = loadSettings.traffic;
const db = connectLoader();
const airports = new Set<string>([...(await findScoredCodes(db)), ...otherAirports]);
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

await db.transaction(async (save) => {
  await save.delete(flightRoutes);
  await inParts(kept, (part) => save.insert(flightRoutes).values(part));
  await save.refreshMaterializedView(q1Expansion);
});
await db.$client.end();
console.log(`${kept.length} rows saved for ${airports.size} airports`);
