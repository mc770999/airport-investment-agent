import type { AirportMonth } from './compare-traffic.ts';
import { fetchAgain } from './fetch-again.ts';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';
const MAX_ROWS = 50_000;

type ApiRow = { origin_airport_code: string; reporting_month: string; total_departures: string; total_passengers: string; total_seats: string };

export async function fetchAirportMonths(airports: Set<string>, firstYear: number): Promise<AirportMonth[]> {
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_departures,total_passengers,total_seats',
    $where: `origin_airport_code in (${[...airports].map((code) => `'${code}'`)}) and reporting_month >= '${firstYear}-01-01T00:00:00'`,
    $limit: String(MAX_ROWS),
  });
  const rows: ApiRow[] = JSON.parse((await fetchAgain(`${TRAFFIC_API}?${query}`)).body.toString('utf8'));
  return rows.map((row) => ({
    airportCode: row.origin_airport_code, month: row.reporting_month.slice(0, 10), flights: Number(row.total_departures), passengers: Number(row.total_passengers), seats: Number(row.total_seats),
  }));
}
