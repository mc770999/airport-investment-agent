import { fetchAgain } from './fetch-again.ts';

export const AIRPORT_TRAFFIC = 'https://data.bts.gov/resource/r495-tyji.json';
const FIRST_YEAR = 2019;
const MOST_ROWS = 50_000;

async function fetchYear(year: number): Promise<Record<string, string>[]> {
  const query = new URLSearchParams({
    $select: 'origin_airport_id,reporting_month,total_departures,total_passengers,total_seats,outbound_international_1', $where: `year = '${year}'`, $limit: String(MOST_ROWS),
  });
  const response = await fetchAgain(`${AIRPORT_TRAFFIC}?${query}`, { timeout: 200_000 });
  return response.json();
}

export async function fetchAirportMonths(lastYear: number) {
  const years = await Promise.all(Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => fetchYear(FIRST_YEAR + i)));
  return years.flat().map((row) => ({
    airport_id: Number(row.origin_airport_id), month: row.reporting_month.slice(0, 10), departures: Number(row.total_departures ?? 0),
    passengers: Number(row.total_passengers ?? 0), seats: Number(row.total_seats ?? 0), international_passengers: Number(row.outbound_international_1 ?? 0),
  }));
}
