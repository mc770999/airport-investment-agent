import { loadSettings } from './lib/config.ts';
import { fetchOnTime, ON_TIME_FILES } from './lib/on-time.ts';
import { connectLoader, saveTables } from './lib/save-rows.ts';

const sql = connectLoader();
const [traffic] = await sql<{ last_day: string }[]>`select covers_until::text as last_day from data_sources where name = 'airport_traffic'`;
if (!traffic) throw new Error('Load the airport traffic first');

const known = new Set((await sql<{ id: number }[]>`select id from airports`).map(({ id }) => id));
const loaded = new Set((await sql<{ month: string }[]>`select distinct month::text from quiet_taxi`).map(({ month }) => month));
const [year, month] = traffic.last_day.split('-').map(Number);
const months = Array.from({ length: loadSettings.delays.loadedMonths }, (_, i) => new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 10));
const isKnown = ({ airport_id: id }: { airport_id: number }) => known.has(id);

for (const day of months.filter((wanted) => !loaded.has(wanted))) {
  const { flights, hours, quietTaxi } = await fetchOnTime(day);
  if (flights < loadSettings.delays.minMonthlyFlights) throw new Error(`Only ${flights} flights received for ${day}, so this month was not saved`);
  console.log(`${day}: ${flights} flights`);
  await saveTables(sql, [
    { table: 'airport_hours', key: ['airport_id', 'month', 'hour'], rows: hours.filter(isKnown) },
    { table: 'quiet_taxi', key: ['airport_id', 'month'], rows: quietTaxi.filter(isKnown) },
  ]);
}

const source = { name: 'on_time', title: 'US Department of Transportation, On-Time Performance', url: ON_TIME_FILES, covers_until: traffic.last_day };
await saveTables(sql, [{ table: 'data_sources', key: ['name'], rows: [source], stampColumn: 'loaded_at' }]);
await sql.end();
