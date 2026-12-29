import { max } from 'drizzle-orm';
import { flightDelays, flightRoutes, airportCongestion } from '../src/server/modules/airports/tables.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, findCodesWithGates, inParts } from './lib/database.ts';
import { downloadOnTimeFile, findNewestPublishedMonth, monthsToLoad, readDelays, unzipOnTimeFile, type FlightDelay } from './lib/on-time.ts';

const { parallelDownloads, minReceivedFlightsPerMonth } = loadSettings.delays;
const db = connectLoader();
const airports = new Set(await findCodesWithGates(db));
const [{ newestRouteMonth }] = await db.select({ newestRouteMonth: max(flightRoutes.month) }).from(flightRoutes);
if (!newestRouteMonth) throw new Error('There are no routes yet. Run npm run load:routes first');

const months = monthsToLoad(await findNewestPublishedMonth(new Date()), newestRouteMonth);
let delays: FlightDelay[] = [];
for (let start = 0; start < months.length; start += parallelDownloads) {
  const group = months.slice(start, start + parallelDownloads);
  const zips = await Promise.all(group.map(downloadOnTimeFile));
  for (const [i, month] of group.entries()) {
    const { flights, rows } = readDelays(unzipOnTimeFile(zips[i], month), month, airports);
    if (flights < minReceivedFlightsPerMonth || rows.length === 0) throw new Error(`Only ${flights} flights received for ${month}, so nothing was saved`);
    delays = delays.concat(rows);
    console.log(`${month}: ${flights} flights read, ${rows.length} rows`);
  }
}

await db.transaction(async (save) => {
  await save.delete(flightDelays);
  await inParts(delays, (part) => save.insert(flightDelays).values(part));
  await save.refreshMaterializedView(airportCongestion);
});
await db.$client.end();
const measured = new Set(delays.map(({ airportCode }) => airportCode));
console.log(`${delays.length} rows saved for ${measured.size} airports. Without delay data: ${[...airports].filter((code) => !measured.has(code)).sort().join(', ')}`);
