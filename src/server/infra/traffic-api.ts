import 'server-only';
import { TrafficApiFailedError } from '@/common/errors/errors';
import { trafficApiSettings } from './config';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

export async function fetchTraffic(codes: string[], firstMonth: string) {
  const { maxRows, maxAttempts, waitMs, timeoutMs } = trafficApiSettings.request;
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_passengers,total_seats',
    $where: `origin_airport_code in (${codes.map((code) => `'${code}'`)}) and reporting_month >= '${firstMonth}T00:00:00'`,
    $limit: String(maxRows),
  });
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${TRAFFIC_API}?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new TrafficApiFailedError({ cause: response.status });
      const rows: ApiRow[] = await response.json();
      return rows.map((row) => ({ airportCode: row.origin_airport_code, month: row.reporting_month.slice(0, 10), passengers: Number(row.total_passengers), seats: Number(row.total_seats) }));
    } catch (cause) {
      if (attempt === maxAttempts) throw cause instanceof TrafficApiFailedError ? cause : new TrafficApiFailedError({ cause });
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}
