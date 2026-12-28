import postgres from 'postgres';
import { REGIONS } from './seed-data.ts';

const url = process.env.DATABASE_LOADER_URL;
if (!url) throw new Error('DATABASE_LOADER_URL is missing');

const regions = Object.keys(REGIONS).map((name) => ({ name }));
const states = Object.entries(REGIONS).flatMap(([region, names]) => Object.entries(names).map(([code, name]) => ({ code, name, region })));

const sql = postgres(url, { prepare: false, max: 1 });
await sql.begin(async (save) => {
  await save`insert into regions ${save(regions)} on conflict (name) do nothing`;
  await save`insert into states ${save(states)} on conflict (code) do update set name = excluded.name, region = excluded.region`;
});
await sql.end();
console.log(`regions: ${regions.length}, states: ${states.length}`);
