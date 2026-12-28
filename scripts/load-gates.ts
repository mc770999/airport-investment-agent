import { countGates, fetchGates, GATE_MAP } from './lib/airport-gates.ts';
import { loadSettings } from './lib/config.ts';
import { connectLoader, saveTables } from './lib/save-rows.ts';

const sql = connectLoader();
const airports = await sql<{ id: number; code: string; latitude: number; longitude: number }[]>`
  select id, code, latitude, longitude from airports a
  where country_code = 'US' and not closed and latitude is not null and longitude is not null
    and exists (select 1 from airport_months m where m.airport_id = a.id and m.passengers > 0)`;
if (airports.length === 0) throw new Error('No airport has traffic yet: run npm run load:traffic first');

const gates = await fetchGates();
if (gates.length < loadSettings.gates.minReceivedGates) throw new Error(`Only ${gates.length} gates received, so nothing was saved`);
const rows = countGates(gates, airports);
console.log(`gates: ${gates.length} received, for ${rows.length} airports`);
await saveTables(sql, [
  { table: 'airport_gates', key: ['airport_id'], rows },
  { table: 'data_sources', key: ['name'], rows: [{ name: 'gates', title: 'OpenStreetMap, airport gates', url: GATE_MAP, covers_until: new Date().toISOString().slice(0, 10) }], stampColumn: 'loaded_at' },
]);
await sql.end();
