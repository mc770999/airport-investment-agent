import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { airportGates, airports } from '../src/server/modules/airports/tables.ts';
import { fetchCodesWithPassengers } from './lib/airport-api.ts';
import { countGates, fetchGates } from './lib/airport-gates.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader } from './lib/database.ts';

const [codes, gates] = await Promise.all([fetchCodesWithPassengers(new Date().getFullYear() - loadSettings.traffic.loadedYears), fetchGates()]);
if (gates.length < loadSettings.gates.minReceivedGates) throw new Error(`Only ${gates.length} gates received, so nothing was saved`);

const db = connectLoader();
const located = await db.select({ id: airports.id, code: airports.code, latitude: sql<number>`${airports.latitude}`, longitude: sql<number>`${airports.longitude}` }).from(airports)
  .where(and(eq(airports.countryCode, 'US'), eq(airports.closed, false), isNotNull(airports.latitude), isNotNull(airports.longitude), inArray(airports.code, codes)));
if (located.length === 0) throw new Error('There are no airports yet. Run npm run load:airports first');

const counted = countGates(gates, located);
const before = new Map((await db.select().from(airportGates)).map((row) => [row.airportId, row.gates]));
const codeOf = new Map(located.map(({ id, code }) => [id, code]));
console.table(counted.filter((row) => before.get(row.airportId) !== row.gates).map((row) => ({ airport: codeOf.get(row.airportId), before: before.get(row.airportId), now: row.gates })));

await db.insert(airportGates).values(counted).onConflictDoUpdate({ target: airportGates.airportId, set: { gates: sql`excluded.gates`, sourceUrl: sql`excluded.source_url` } });
await db.$client.end();
console.log(`Gates saved for ${counted.length} airports. The table above shows what changed`);
