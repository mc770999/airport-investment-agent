import { expect, test, vi } from 'vitest';
import { dbCache } from '@/server/db/cache';

const { saved } = vi.hoisted(() => ({ saved: new Map<string, unknown>() }));

vi.mock('next/cache', () => ({
  unstable_cache: (read: () => Promise<unknown>, key: string[], { revalidate }: { revalidate: number }) => async () => {
    const name = `${key.join('|')} for ${revalidate}`;
    if (!saved.has(name)) saved.set(name, await read());
    return saved.get(name);
  },
}));

test('the same question reads the database once, and another month, airport or read is never mixed with it', async () => {
  const read = vi.fn(async (ids: number[], until: string) => `${ids} ${until}`);
  const routes = dbCache('routes', read);
  expect([await routes([1], '2026-08-31'), await routes([1], '2026-08-31')]).toEqual(['1 2026-08-31', '1 2026-08-31']);
  expect(read).toHaveBeenCalledTimes(1);

  expect(await routes([1], '2026-09-30')).toBe('1 2026-09-30');
  expect(await routes([1, 2], '2026-08-31')).toBe('1,2 2026-08-31');
  expect(await dbCache('delays', async (ids: number[], until: string) => `delays ${ids} ${until}`)([1], '2026-08-31')).toBe('delays 1 2026-08-31');
  expect([...saved.keys()].every((name) => name.endsWith(' for 86400'))).toBe(true);
});
