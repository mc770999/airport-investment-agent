import { readCsv } from './csv.ts';
import { downloadTable } from './transtats.ts';

const AIRPORT_LIST = {
  table: 'gnoyr_VQ=FLL&QO_fu146_anzr=N8vn6v10%20f722146%20gnoyrf',
  file: 'T_MASTER_CORD.csv',
  columns: [
    'AIRPORT_ID', 'AIRPORT', 'DISPLAY_AIRPORT_NAME', 'DISPLAY_AIRPORT_CITY_NAME_FULL', 'CITY_MARKET_ID', 'DISPLAY_CITY_MARKET_NAME_FULL', 'AIRPORT_STATE_CODE', 'AIRPORT_STATE_NAME',
    'AIRPORT_COUNTRY_CODE_ISO', 'AIRPORT_COUNTRY_NAME', 'LATITUDE', 'LONGITUDE', 'AIRPORT_IS_CLOSED', 'AIRPORT_IS_LATEST',
  ],
};

const uniqueBy = <Row>(rows: Row[], key: (row: Row) => unknown) => [...new Map(rows.map((row) => [key(row), row])).values()];

export const fetchAirportList = async () => readAirportList(await downloadTable(AIRPORT_LIST));

export function readAirportList(csv: string) {
  const rows = readCsv(csv).filter((row) => row.AIRPORT_IS_LATEST === '1');
  const inStates = rows.filter((row) => row.AIRPORT_STATE_CODE);
  return {
    countries: uniqueBy(rows.map((row) => ({ code: row.AIRPORT_COUNTRY_CODE_ISO, name: row.AIRPORT_COUNTRY_NAME })), ({ code }) => code),
    states: uniqueBy(inStates.map((row) => ({ code: row.AIRPORT_STATE_CODE, name: row.AIRPORT_STATE_NAME })), ({ code }) => code),
    cityAreas: uniqueBy(rows.map((row) => ({ id: Number(row.CITY_MARKET_ID), name: row.DISPLAY_CITY_MARKET_NAME_FULL })), ({ id }) => id),
    airports: uniqueBy(
      rows.map((row) => ({
        id: Number(row.AIRPORT_ID), code: row.AIRPORT, name: row.DISPLAY_AIRPORT_NAME, city: row.DISPLAY_AIRPORT_CITY_NAME_FULL, cityAreaId: Number(row.CITY_MARKET_ID),
        stateCode: row.AIRPORT_STATE_CODE || null, countryCode: row.AIRPORT_COUNTRY_CODE_ISO, latitude: row.LATITUDE === '' ? null : Number(row.LATITUDE), longitude: row.LONGITUDE === '' ? null : Number(row.LONGITUDE),
        closed: row.AIRPORT_IS_CLOSED === '1',
      })),
      ({ id }) => id,
    ),
  };
}
