import { sql } from 'drizzle-orm';
import { expect, test, vi } from 'vitest';
import messages from '@/common/messages/en.json';
import { db } from '@/server/db';
import { rankExpansionCandidates } from '@/server/modules/airports/action';

vi.mock('@/server/db', async () => {
  const { fillRoutes, trafficRows } = await import('../../../airport-traffic');
  return { db: await (await import('../../../database')).createTestDatabase(`${fillRoutes([trafficRows('BOS', [12_000, 12_000, 12_000, 12_000], 0.8)])}`) };
});

const failure = { ok: false, code: 'AIRPORT_DATA_MISSING', canRetry: true };
const rank = () => rankExpansionCandidates({ region: 'New England' });

test('missing airports or routes have their own error, with a text for the user', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await rank()).toEqual(failure);

  const { NEW_ENGLAND } = await import('../../../airport-traffic');
  await db.execute(sql`reset role`);
  for (const statement of `${NEW_ENGLAND} delete from flight_routes; refresh materialized view airport_annual_traffic;`.split(';').filter((text) => text.trim())) await db.execute(sql.raw(statement));
  expect(await rank()).toEqual(failure);
  expect(messages.errors.AIRPORT_DATA_MISSING).toContain('not available');
});
