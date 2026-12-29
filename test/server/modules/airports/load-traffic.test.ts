import { existsSync, readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { GET } from '@/app/api/cron/load-traffic/route';
import { db } from '@/server/db';
import { airportTraffic } from '@/server/modules/airports/tables';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND } = await import('../../../airport-traffic');
  const testDb = await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ('BOS', '2026-08-01', 5, 10)`);
  const withLoader = async (work: (loader: typeof testDb) => Promise<unknown>) => {
    await testDb.execute('set role airport_loader');
    return work(testDb).finally(() => testDb.execute('set role airport_app'));
  };
  return { db: testDb, withLoader };
});

const apiRow = (code: string, month: string) => ({ origin_airport_code: code, reporting_month: `${month}T00:00:00.000`, total_passengers: '70', total_seats: '100' });
const months = ['BOS', 'BDL', 'PVD', 'PWM', 'HVN', 'BTV', 'MHT', 'BGR', 'ORH', 'PQI', 'AUG', 'JFK'].flatMap((code) => [apiRow(code, '2026-08-01'), apiRow(code, '2026-09-01')]);
const callWith = (authorization?: string) => GET(new Request('https://example.com/api/cron/load-traffic', { headers: authorization ? { authorization } : {} }));
const saved = () => db.select().from(airportTraffic).where(eq(airportTraffic.airportCode, 'BOS')).orderBy(airportTraffic.month);
const api = vi.fn();

beforeEach(() => {
  vi.stubEnv('CRON_SECRET', 'a-secret-for-tests');
  vi.stubGlobal('fetch', api.mockReset());
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('only a request with the secret can start the load', async () => {
  expect((await callWith()).status).toBe(401);
  expect((await callWith('Bearer wrong')).status).toBe(401);
  vi.stubEnv('CRON_SECRET', undefined);
  expect((await callWith('Bearer undefined')).status).toBe(401);
  expect(api).not.toHaveBeenCalled();
});

test('nothing is saved when too many airports do not have the newest month', async () => {
  api.mockResolvedValue(Response.json(months.filter(({ origin_airport_code: code, reporting_month: month }) => !(['PQI', 'AUG'].includes(code) && month.startsWith('2026-09')))));
  const answer = await callWith('Bearer a-secret-for-tests');
  expect(answer.status).toBe(500);
  expect(await answer.json()).toMatchObject({ code: 'NEWEST_MONTH_MISSING' });
  expect(console.error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ cause: ['AUG', 'PQI'] }));
  expect(await saved()).toEqual([{ airportCode: 'BOS', month: '2026-08-01', passengers: 5, seats: 10 }]);
});

test.each([['refuses', () => Promise.resolve(new Response('', { status: 503 })), 503], ['cannot be reached', () => Promise.reject(new TypeError('fetch failed')), expect.any(TypeError)]])('an API that %s has its own error, and nothing is saved', async (_, answerWith, cause) => {
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  api.mockImplementation(answerWith);
  const waiting = callWith('Bearer a-secret-for-tests');
  await vi.waitFor(async () => {
    await vi.advanceTimersByTimeAsync(2000);
    expect(api).toHaveBeenCalledTimes(10);
  }, { interval: 1, timeout: 4000 });
  const answer = await waiting;
  vi.useRealTimers();
  expect(await answer.json()).toMatchObject({ code: 'TRAFFIC_API_FAILED' });
  expect(console.error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ cause }));
  expect(await saved()).toHaveLength(1);
});

test('new months are added and changed months are corrected', async () => {
  api.mockResolvedValue(Response.json(months));
  const answer = await callWith('Bearer a-secret-for-tests');
  expect(await answer.json()).toEqual({ ok: true, data: { months: 24, airports: 12, firstMonth: '2026-06-01', newestMonth: '2026-09-01', withoutNewestMonth: [] } });
  expect(await saved()).toEqual([{ airportCode: 'BOS', month: '2026-08-01', passengers: 70, seats: 100 }, { airportCode: 'BOS', month: '2026-09-01', passengers: 70, seats: 100 }]);
});

const askedFrom = () => new URL(String(api.mock.calls[0][0])).searchParams.get('$where');

test('the weekly job asks only from two months before the last saved month', async () => {
  api.mockResolvedValue(Response.json(months));
  await callWith('Bearer a-secret-for-tests');
  expect(api).toHaveBeenCalledTimes(1);
  expect(askedFrom()).toContain("reporting_month >= '2026-07-01T00:00:00'");
});

test('without saved traffic, the weekly job loads all years', async () => {
  await db.execute('reset role');
  await db.delete(airportTraffic);
  api.mockResolvedValue(Response.json(months));
  expect((await callWith('Bearer a-secret-for-tests')).status).toBe(200);
  expect(askedFrom()).toContain(`reporting_month >= '${new Date().getFullYear() - 5}-01-01T00:00:00'`);
});

test('one airport without the newest month is named, and the others are saved', async () => {
  api.mockResolvedValue(Response.json(months.filter(({ origin_airport_code: code, reporting_month: month }) => !(code === 'AUG' && month.startsWith('2026-09')))));
  expect(await (await callWith('Bearer a-secret-for-tests')).json()).toMatchObject({ ok: true, data: { months: 23, withoutNewestMonth: ['AUG'] } });
});

test('the schedule points to an address that exists', () => {
  const { crons }: { crons: { path: string }[] } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  expect(crons).toHaveLength(1);
  for (const { path } of crons) expect(existsSync(`src/app${path}/route.ts`)).toBe(true);
});
