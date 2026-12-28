import { sql } from 'drizzle-orm';
import { airportTraffic } from '../src/server/modules/airports/tables.ts';
import { fetchAirportMonths } from './lib/airport-api.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, findCodesWithGates, inParts } from './lib/database.ts';
import { withoutMonth } from './lib/newest-month.ts';

const { loadedYears, minWithNewestMonthPercent } = loadSettings.traffic;
const db = connectLoader();
const codes = await findCodesWithGates(db);
const rows = (await fetchAirportMonths(new Set(codes), new Date().getFullYear() - loadedYears)).map(({ airportCode, month, passengers, seats }) => ({ airportCode, month, passengers, seats }));

const { newestMonth, late, latePercent } = withoutMonth(codes, rows);
if (latePercent > 100 - minWithNewestMonthPercent) throw new Error(`Nothing was saved. ${late.length} of ${codes.length} airports do not have the newest month yet`);

await db.transaction((save) =>
  inParts(rows, (part) =>
    save.insert(airportTraffic).values(part).onConflictDoUpdate({ target: [airportTraffic.airportCode, airportTraffic.month], set: { passengers: sql`excluded.passengers`, seats: sql`excluded.seats` } }),
  ),
);
await db.$client.end();
console.log(`${rows.length} months saved for ${codes.length} airports, until ${newestMonth}. Without the newest month: ${late.join(', ') || 'none'}`);
