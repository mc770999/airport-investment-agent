import { airportCongestion, runways } from '../src/server/modules/airports/tables.ts';
import { connectLoader, findAirportsWithGates, inParts } from './lib/database.ts';
import { fetchFaaRunways, matchRunways } from './lib/runways.ts';

const db = connectLoader();
const airports = await findAirportsWithGates(db);
const { faaAirports, faaRunways } = await fetchFaaRunways(airports.map(({ code }) => code));
const { rows, problems } = matchRunways(airports, faaAirports, faaRunways);
if (problems.length > 0) throw new Error(`Nothing was saved. ${problems.join(', ')}`);

await db.transaction(async (save) => {
  await save.delete(runways);
  await inParts(rows, (part) => save.insert(runways).values(part));
  await save.refreshMaterializedView(airportCongestion);
});
await db.$client.end();
console.log(`${rows.length} runways saved for ${airports.length} airports`);
