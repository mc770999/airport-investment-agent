import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { SCORED_REGION } from '../../src/server/modules/airports/constants.ts';
import { airportGates, airports, states } from '../../src/server/modules/airports/tables.ts';
import { loadSettings } from './config.ts';

type Loader = Pick<ReturnType<typeof drizzle>, 'select'>;

export function connectLoader() {
  const url = process.env.DATABASE_LOADER_URL;
  if (!url) throw new Error('DATABASE_LOADER_URL is missing');
  return drizzle(postgres(url, { prepare: false, max: 1 }));
}

export async function findScoredCodes(db: Loader) {
  const found = await db.select({ code: airports.code }).from(airports)
    .innerJoin(states, eq(states.code, airports.stateCode)).innerJoin(airportGates, eq(airportGates.airportId, airports.id))
    .where(and(eq(states.region, SCORED_REGION), eq(airports.closed, false)));
  if (found.length === 0) throw new Error('There are no airports with gates yet. Run npm run load:airports and npm run load:gates first');
  return found.map(({ code }) => code);
}

export async function inParts<Row>(rows: Row[], save: (part: Row[]) => Promise<unknown>) {
  for (let start = 0; start < rows.length; start += loadSettings.database.rowsPerInsert) await save(rows.slice(start, start + loadSettings.database.rowsPerInsert));
}
