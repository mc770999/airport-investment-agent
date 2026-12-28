import { sql } from 'drizzle-orm';
import { expect, test, vi } from 'vitest';
import messages from '@/common/messages/en.json';
import { runSafely } from '@/server/infra/run-action';
import { db } from '@/server/db';
import { ourWeights, rankCandidates } from '@/server/modules/airports/public';

vi.mock('@/server/db', async () => {
  const { trafficRows } = await import('../../../airport-traffic');
  return { db: await (await import('../../../database')).createTestDatabase(`insert into airport_traffic values ${trafficRows('BOS', [12_000, 12_000, 12_000, 12_000], 0.8)}`) };
});

const failure = { ok: false, code: 'AIRPORT_DATA_MISSING', canRetry: true };
const rank = () => runSafely('rankCandidates', () => rankCandidates(ourWeights()));

test('missing airports or traffic have their own error, with a text for the user', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await rank()).toEqual(failure);

  const { NEW_ENGLAND } = await import('../../../airport-traffic');
  await db.execute(sql`reset role`);
  for (const statement of `${NEW_ENGLAND} delete from airport_traffic;`.split(';').filter((text) => text.trim())) await db.execute(sql.raw(statement));
  expect(await rank()).toEqual(failure);
  expect(messages.errors.AIRPORT_DATA_MISSING).toContain('not available');
});
