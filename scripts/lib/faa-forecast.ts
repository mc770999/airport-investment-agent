import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';
import { readFirstSheet } from './xlsx.ts';
import { unzipBytes } from './zip.ts';

export const FORECAST_FILE = 'https://taf.faa.gov/Downloads/APO100_TAF_Final_2025.zip';
const RENAMED_SINCE: Record<string, string> = { PBI: 'DJT' };
const PASSENGER_COLUMNS = ['aac', 'aat', 'commuter', 'us_flag', 'frgn_flag'];

export async function fetchForecasts() {
  const response = await fetchAgain(FORECAST_FILE, { timeout: loadSettings.forecasts.requestTimeoutMs });
  const rows = readFirstSheet(unzipBytes(Buffer.from(await response.arrayBuffer()), 'Enplanements.xlsx'));

  const years = rows.map((row) => ({
    code: RENAMED_SINCE[row.locid] ?? row.locid, year: Number(row.ayear), isForecast: row.scenario === '1', passengers: PASSENGER_COLUMNS.reduce((sum, column) => sum + Number(row[column]), 0),
  }));
  const served = new Set(years.filter(({ passengers }) => passengers > 0).map(({ code }) => code));
  return years.filter(({ code, year }) => year >= loadSettings.forecasts.firstYear && served.has(code));
}
