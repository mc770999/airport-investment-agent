import { REGIONS } from '../src/common/data/regions.ts';
import { loadSettings } from './lib/config.ts';
import { fetchDotAirports } from './lib/dot-airports.ts';
import { fetchFaaAirports, matchFaaAirport } from './lib/faa-airports.ts';
import { connectLoader, type Row, saveTables } from './lib/save-rows.ts';

const uniqueBy = (rows: Row[], key: string) => [...new Map(rows.map((row) => [row[key], row])).values()];
const regionOf = (state: string) => Object.entries(REGIONS).find(([, states]) => (states as readonly string[]).includes(state))?.[0] ?? null;

const [dotAirports, faaAirports] = await Promise.all([fetchDotAirports(), fetchFaaAirports()]);
if (dotAirports.length < loadSettings.airports.minReceivedAirports) throw new Error(`Only ${dotAirports.length} airports received, so nothing was saved`);

const dotCodes = new Set(dotAirports.filter((row) => row.AIRPORT_COUNTRY_CODE_ISO === 'US' && row.AIRPORT_IS_CLOSED !== '1').map((row) => row.AIRPORT));

const airports = dotAirports.map((row): Row => {
  const place = { code: row.AIRPORT, latitude: Number(row.LATITUDE), longitude: Number(row.LONGITUDE) };
  const located = row.LATITUDE !== '' && row.LONGITUDE !== '';
  const faa = located && row.AIRPORT_STATE_CODE ? matchFaaAirport(place, faaAirports, dotCodes) : undefined;
  return {
    id: Number(row.AIRPORT_ID), code: row.AIRPORT, faa_code: faa?.code ?? null, name: row.DISPLAY_AIRPORT_NAME, city: row.DISPLAY_AIRPORT_CITY_NAME_FULL,
    city_area_id: Number(row.CITY_MARKET_ID), state_code: row.AIRPORT_STATE_CODE || null, country_code: row.AIRPORT_COUNTRY_CODE_ISO,
    latitude: located ? place.latitude : null, longitude: located ? place.longitude : null, public_use: faa?.publicUse ?? null, closed: row.AIRPORT_IS_CLOSED === '1',
  };
});
const inStates = dotAirports.filter((row) => row.AIRPORT_STATE_CODE);

const sql = connectLoader();
await saveTables(sql, [
  { table: 'countries', key: ['code'], rows: uniqueBy(dotAirports.map((row) => ({ code: row.AIRPORT_COUNTRY_CODE_ISO, name: row.AIRPORT_COUNTRY_NAME })), 'code') },
  { table: 'regions', key: ['name'], rows: Object.keys(REGIONS).map((name) => ({ name })) },
  { table: 'states', key: ['code'], rows: uniqueBy(inStates.map((row) => ({ code: row.AIRPORT_STATE_CODE, name: row.AIRPORT_STATE_NAME, region: regionOf(row.AIRPORT_STATE_CODE) })), 'code') },
  { table: 'city_areas', key: ['id'], rows: uniqueBy(dotAirports.map((row) => ({ id: Number(row.CITY_MARKET_ID), name: row.DISPLAY_CITY_MARKET_NAME_FULL })), 'id') },
  { table: 'airports', key: ['id'], rows: uniqueBy(airports, 'id'), stampColumn: 'updated_at' },
]);
await sql.end();
