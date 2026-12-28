import postgres from 'postgres';
import { AIRPORTS } from '../src/server/modules/airports/constants.ts';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';
const loadSettings = { traffic: { loadedYears: 5, maxRows: 5000 }, retry: { maxAttempts: 10, waitMs: 2000, requestTimeoutMs: 20_000 } } as const;

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

async function fetchTraffic(): Promise<ApiRow[]> {
  const { loadedYears, maxRows } = loadSettings.traffic;
  const { maxAttempts, waitMs, requestTimeoutMs } = loadSettings.retry;
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_passengers,total_seats',
    $where: `origin_airport_code in (${AIRPORTS.map(({ code }) => `'${code}'`)}) and reporting_month >= '${new Date().getFullYear() - loadedYears}-01-01T00:00:00'`,
    $limit: String(maxRows),
  });
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${TRAFFIC_API}?${query}`, { signal: AbortSignal.timeout(requestTimeoutMs) });
      if (!response.ok) throw new Error(`The traffic API answered ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      console.log(`Try ${attempt} failed, trying again`);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

const url = process.env.DATABASE_LOADER_URL;
if (!url) throw new Error('DATABASE_LOADER_URL is missing');

const rows = (await fetchTraffic()).map((row) => ({ airport_code: row.origin_airport_code, month: row.reporting_month.slice(0, 10), passengers: Number(row.total_passengers), seats: Number(row.total_seats) }));
const missing = AIRPORTS.filter(({ code }) => !rows.some(({ airport_code }) => airport_code === code));
if (missing.length > 0) throw new Error(`No traffic for ${missing.map(({ code }) => code)}. Nothing was saved`);

const sql = postgres(url, { prepare: false, max: 1 });
await sql`insert into airport_traffic ${sql(rows)} on conflict (airport_code, month) do update set passengers = excluded.passengers, seats = excluded.seats`;
await sql.end();
console.log(`${rows.length} months saved for ${AIRPORTS.length} airports, until ${rows.map(({ month }) => month).sort().at(-1)}`);
