import { flightRoutes, q1Expansion, q2Congestion, q3LongFlights, q4RouteMonths } from '../src/server/modules/airports/tables.ts';
import { fetchAirportMonths } from './lib/airport-api.ts';
import { compareTraffic } from './lib/compare-traffic.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, findCodesWithGates, inParts } from './lib/database.ts';
import { downloadRouteFile, readRoutes, type RouteMonth } from './lib/route-file.ts';

const { loadedYears } = loadSettings.traffic;
const db = connectLoader();
const airports = new Set(await findCodesWithGates(db));
const firstYear = new Date().getFullYear() - loadedYears + 1;

const airportMonths = await fetchAirportMonths(airports, firstYear);
let routes: RouteMonth[] = [];
for (let year = firstYear; year < firstYear + loadedYears; year++) {
  routes = routes.concat(readRoutes(await downloadRouteFile(year), airports));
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
  await save.refreshMaterializedView(q2Congestion);
  await save.refreshMaterializedView(q3LongFlights);
  await save.refreshMaterializedView(q4RouteMonths);
});
await db.$client.end();
console.log(`${kept.length} rows saved for ${airports.size} airports`);
