import type { AirportMonth } from './compare-traffic.ts';
import { fetchAgain } from './fetch-again.ts';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';
const MAX_ROWS = 50_000;

type ApiRow = { origin_airport_code: string; reporting_month: string; total_departures: string; total_passengers: string; total_seats: string };

const request = async <Row>(query: Record<string, string>): Promise<Row[]> => JSON.parse((await fetchAgain(`${TRAFFIC_API}?${new URLSearchParams({ ...query, $limit: String(MAX_ROWS) })}`)).body.toString('utf8'));

export async function fetchCodesWithPassengers(firstYear: number) {
  const rows = await request<{ origin_airport_code: string }>({ $select: 'origin_airport_code', $where: `total_passengers > 0 and reporting_month >= '${firstYear}-01-01T00:00:00'`, $group: 'origin_airport_code' });
  return rows.map((row) => row.origin_airport_code);
}

export async function fetchAirportMonths(airports: Set<string>, firstYear: number): Promise<AirportMonth[]> {
  const rows = await request<ApiRow>({
    $select: 'origin_airport_code,reporting_month,total_departures,total_passengers,total_seats',
    $where: `origin_airport_code in (${[...airports].map((code) => `'${code}'`)}) and reporting_month >= '${firstYear}-01-01T00:00:00'`,
  });
  return rows.map((row) => ({
    airportCode: row.origin_airport_code, month: row.reporting_month.slice(0, 10), flights: Number(row.total_departures), passengers: Number(row.total_passengers), seats: Number(row.total_seats),
  }));
}
