import { AIRPORT_TRAFFIC, fetchAirportMonths } from './lib/airport-months.ts';
import { loadSettings } from './lib/config.ts';
import { FORECAST_FILE, fetchForecasts } from './lib/faa-forecast.ts';
import { fetchRouteMonths } from './lib/route-months.ts';
import { connectLoader, type Row, saveTables, type TableRows } from './lib/save-rows.ts';

const FEWEST_ROWS = { traffic: loadSettings.traffic.minReceivedRows, routes: loadSettings.routes.minReceivedRows, forecasts: loadSettings.forecasts.minReceivedRows };
const LAST_FORECAST_DAY = '2055-09-30';
const thisYear = new Date().getFullYear();

type Airport = { id: number; code: string; faa_code: string | null; country_code: string; closed: boolean };
type Source = Row & { name: string; title: string; url: string; covers_until: string };
type Loaded = Omit<TableRows, 'rows'> & { rows: Row[]; received: number; source: Source };

const lastDayOf = (rows: { month: string }[]) => {
  const last = rows.reduce((latest, { month }) => (month > latest ? month : latest), '');
  return new Date(Date.UTC(Number(last.slice(0, 4)), Number(last.slice(5, 7)), 0)).toISOString().slice(0, 10);
};

const loaders: Record<keyof typeof FEWEST_ROWS, (airports: Airport[]) => Promise<Loaded>> = {
  async traffic(airports) {
    const months = await fetchAirportMonths(thisYear);
    const known = new Set(airports.map(({ id }) => id));
    return {
      table: 'airport_months', key: ['airport_id', 'month'], received: months.length, rows: months.filter((row) => known.has(row.airport_id)),
      source: { name: 'airport_traffic', title: 'US Department of Transportation, T-100 traffic by airport', url: AIRPORT_TRAFFIC, covers_until: lastDayOf(months) },
    };
  },
  async routes(airports) {
    const months = [...(await fetchRouteMonths(String(thisYear - 1))), ...(await fetchRouteMonths(String(thisYear)))];
    const known = new Set(airports.map(({ id }) => id));
    return {
      table: 'route_months', key: ['origin_id', 'month', 'destination_id', 'cargo_only'], received: months.length,
      rows: months.filter((row) => known.has(row.origin_id) && known.has(row.destination_id)),
      source: { name: 'route_traffic', title: 'US Department of Transportation, T-100 traffic by route', url: 'https://www.transtats.bts.gov/', covers_until: lastDayOf(months) },
    };
  },
  async forecasts(airports) {
    const years = await fetchForecasts();
    const open = airports.filter(({ country_code: country, closed }) => country === 'US' && !closed);
    const idByCode = new Map(open.map(({ id, code, faa_code: faaCode }) => [faaCode ?? code, id]));
    const missing = years.filter(({ code, year }) => year === thisYear && !idByCode.has(code)).sort((a, b) => b.passengers - a.passengers);
    console.log(`forecasts without an airport: ${missing.length}, largest: ${missing.slice(0, loadSettings.forecasts.maxLoggedMissingAirports).map(({ code, passengers }) => `${code} ${passengers}`).join(', ')}`);
    return {
      table: 'forecasts', key: ['airport_id', 'year'], received: years.length,
      rows: years.flatMap(({ code, year, passengers, isForecast }) => (idByCode.has(code) ? [{ airport_id: idByCode.get(code)!, year, passengers, is_forecast: isForecast }] : [])),
      source: { name: 'forecast', title: 'FAA Terminal Area Forecast 2025', url: FORECAST_FILE, covers_until: LAST_FORECAST_DAY },
    };
  },
};

const isLoader = (name: string): name is keyof typeof loaders => name in loaders;
const chosen = process.argv.slice(2).filter(isLoader);
const sql = connectLoader();
const airports = await sql<Airport[]>`select id, code, faa_code, country_code, closed from airports order by closed desc, id`;

for (const name of chosen.length > 0 ? chosen : Object.keys(loaders).filter(isLoader)) {
  const { received, source, ...table } = await loaders[name](airports);
  if (received < FEWEST_ROWS[name]) throw new Error(`Only ${received} rows of ${name} received, so nothing was saved`);
  console.log(`${name}: ${received} received, ${received - table.rows.length} left out, until ${source.covers_until}`);
  await saveTables(sql, [table, { table: 'data_sources', key: ['name'], rows: [source], stampColumn: 'loaded_at' }]);
}
await sql.end();
