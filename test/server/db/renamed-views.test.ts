import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, test } from 'vitest';

const MIGRATIONS = `${import.meta.dirname}/../../../src/server/db/migrations`;
const RENAMED = [
  ['q1_expansion', 'airport_annual_traffic'], ['q2_congestion', 'airport_congestion'],
  ['q3_long_flights', 'route_annual_totals'], ['q4_route_months', 'route_monthly_passengers'],
] as const;

const client = new PGlite();
// As in Supabase: the web roles exist and get rights on every new table and view.
await client.exec('create role anon; create role authenticated; alter default privileges grant all on tables to anon, authenticated;');
for (const file of readdirSync(MIGRATIONS).sort()) await client.exec(`begin; ${readFileSync(`${MIGRATIONS}/${file}`, 'utf8')}; commit;`);
await client.exec(`insert into flight_routes values ('BOS', 'JFK', '2026-08-01', false, 200, false, 30, 100, 200);
  insert into flight_delays values ('BOS', 'JFK', '2026-08-01', 1, 0, 0, 10, 1, 1, 0);
  ${RENAMED.map(([, name]) => `refresh materialized view ${name};`).join(' ')}`);

async function as<Result>(role: string, work: () => Promise<Result>) {
  await client.exec(`set role ${role}`);
  try {
    return await work();
  } finally {
    await client.exec('reset role');
  }
}
const rowsOf = async (view: string) => (await client.query(`select * from ${view}`)).rows;

test.each(RENAMED)('the app reads the same rows from %s and %s', async (oldName, name) => {
  await as('airport_app', async () => {
    const rows = await rowsOf(name);
    expect(rows).not.toHaveLength(0);
    expect(await rowsOf(oldName)).toEqual(rows);
    await expect(client.query(`delete from ${oldName}`)).rejects.toThrow();
  });
});

test.each(RENAMED.flat())('the web roles cannot read %s', async (view) => {
  for (const role of ['anon', 'authenticated']) await as(role, () => expect(rowsOf(view)).rejects.toThrow('permission denied'));
});

test('the loader may refresh the views under their new names', async () => {
  await as('airport_loader', async () => {
    for (const [, name] of RENAMED) await client.exec(`refresh materialized view ${name}`);
  });
});
