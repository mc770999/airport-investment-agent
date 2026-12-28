import { beforeEach, expect, test, vi } from 'vitest';
import { dbCache } from '@/server/db/cache';
import { refreshData } from '@/server/modules/airports/action';
import { airportMonths, dataSources, routeMonths } from '@/server/modules/airports/tables';

const { saved } = vi.hoisted(() => ({ saved: new Map<string, { result: unknown; tags: string[] }>() }));

vi.mock('@/server/db', () => ({ db: {} }));
vi.mock('next/cache', () => ({
  unstable_cache: (read: () => Promise<unknown>, key: string[], { revalidate, tags }: { revalidate: number; tags: string[] }) => async () => {
    const name = `${key.join('|')} for ${revalidate}`;
    if (!saved.has(name)) saved.set(name, { result: await read(), tags });
    return saved.get(name)?.result;
  },
  revalidateTag: (tag: string) => saved.forEach(({ tags }, name) => tags.includes(tag) && saved.delete(name)),
}));

beforeEach(() => {
  saved.clear();
  vi.stubEnv('DATA_REFRESH_SECRET', 'right-secret');
});

test('the same question reads the database once, and another month, airport or read is never mixed with it', async () => {
  const read = vi.fn(async (ids: number[], until: string) => `${ids} ${until}`);
  const routes = dbCache(read, 'routes', [routeMonths]);
  expect([await routes([1], '2026-08-31'), await routes([1], '2026-08-31')]).toEqual(['1 2026-08-31', '1 2026-08-31']);
  expect(read).toHaveBeenCalledTimes(1);

  expect(await routes([1], '2026-09-30')).toBe('1 2026-09-30');
  expect(await routes([1, 2], '2026-08-31')).toBe('1,2 2026-08-31');
  expect(await dbCache(async (ids: number[], until: string) => `delays ${ids} ${until}`, 'delays', [routeMonths])([1], '2026-08-31')).toBe('delays 1 2026-08-31');
  expect([...saved.keys()].every((name) => name.endsWith(' for 86400'))).toBe(true);
});

test('new data clears only the reads that use a changed table', async () => {
  const traffic = vi.fn(async () => 'traffic');
  const routes = vi.fn(async () => 'routes');
  const readAll = async () => {
    await dbCache(traffic, 'traffic', [airportMonths, dataSources])();
    await dbCache(routes, 'routes', [routeMonths])();
  };
  await readAll();
  expect(await refreshData({ secret: 'right-secret', tables: ['airport_months'] })).toMatchObject({ ok: true });
  await readAll();
  expect([traffic.mock.calls.length, routes.mock.calls.length]).toEqual([2, 1]);
});

test('nobody can clear the cache without the secret, also when no secret is set', async () => {
  await dbCache(async () => 1, 'one', [airportMonths])();
  expect(await refreshData({ secret: 'wrong', tables: ['airport_months'] })).toMatchObject({ ok: false, code: 'INVALID_INPUT' });
  vi.stubEnv('DATA_REFRESH_SECRET', '');
  expect(await refreshData({ secret: '', tables: ['airport_months'] })).toMatchObject({ ok: false });
  expect(saved.size).toBe(1);
});
