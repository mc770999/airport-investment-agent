import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';

export const AIRPORT_TRAFFIC = 'https://data.bts.gov/resource/r495-tyji.json';

async function fetchYear(year: number): Promise<Record<string, string>[]> {
  const query = new URLSearchParams({
    $select: 'origin_airport_id,reporting_month,total_departures,total_passengers,total_seats,outbound_international_1', $where: `year = '${year}'`, $limit: String(loadSettings.traffic.maxRowsPerYear),
  });
  const response = await fetchAgain(`${AIRPORT_TRAFFIC}?${query}`, { timeout: loadSettings.traffic.requestTimeoutMs });
  return response.json();
}

export async function fetchAirportMonths(lastYear: number) {
  const years = await Promise.all(Array.from({ length: lastYear - loadSettings.traffic.firstYear + 1 }, (_, i) => fetchYear(loadSettings.traffic.firstYear + i)));
  return years.flat().map((row) => ({
    airport_id: Number(row.origin_airport_id), month: row.reporting_month.slice(0, 10), departures: Number(row.total_departures ?? 0),
    passengers: Number(row.total_passengers ?? 0), seats: Number(row.total_seats ?? 0), international_passengers: Number(row.outbound_international_1 ?? 0),
  }));
}
