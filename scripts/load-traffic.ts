import { connectLoader, findScoredCodes } from './lib/database.ts';

const TRAFFIC_API = 'https://data.bts.gov/resource/r495-tyji.json';
const loadSettings = { traffic: { loadedYears: 5, maxRows: 5000 }, retry: { maxAttempts: 10, waitMs: 2000, requestTimeoutMs: 20_000 } } as const;

type ApiRow = { origin_airport_code: string; reporting_month: string; total_passengers: string; total_seats: string };

async function fetchTraffic(codes: string[]): Promise<ApiRow[]> {
  const { loadedYears, maxRows } = loadSettings.traffic;
  const { maxAttempts, waitMs, requestTimeoutMs } = loadSettings.retry;
  const query = new URLSearchParams({
    $select: 'origin_airport_code,reporting_month,total_passengers,total_seats',
    $where: `origin_airport_code in (${codes.map((code) => `'${code}'`)}) and reporting_month >= '${new Date().getFullYear() - loadedYears}-01-01T00:00:00'`,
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

const db = connectLoader();
const codes = await findScoredCodes(db);

const rows = (await fetchTraffic(codes)).map((row) => ({ airport_code: row.origin_airport_code, month: row.reporting_month.slice(0, 10), passengers: Number(row.total_passengers), seats: Number(row.total_seats) }));
const missing = codes.filter((code) => !rows.some(({ airport_code }) => airport_code === code));
if (missing.length > 0) throw new Error(`No traffic for ${missing}. Nothing was saved`);

const sql = db.$client;
await sql`insert into airport_traffic ${sql(rows)} on conflict (airport_code, month) do update set passengers = excluded.passengers, seats = excluded.seats`;
await sql.end();
console.log(`${rows.length} months saved for ${codes.length} airports, until ${rows.map(({ month }) => month).sort().at(-1)}`);
