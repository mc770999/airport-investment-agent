import { expect, test, vi } from 'vitest';
import { ourWeights, rankCandidates } from '@/server/modules/airports/public';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const traffic = ['BOS', 'ACK', 'JFK', 'OLD'].map((code) => trafficRows(code, [12_000, 12_000, 12_000, 12_000], 0.8));
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${traffic.join(', ')}`) };
});

test('only open airports in New England with a known gate count are scored', async () => {
  const { candidates, incomplete } = await rankCandidates(ourWeights());
  expect(candidates.map(({ code, city, gates }) => ({ code, city, gates }))).toEqual([{ code: 'BOS', city: 'Boston, MA', gates: 110 }]);
  expect(incomplete.map(({ code }) => code)).toEqual(['AUG', 'BDL', 'BGR', 'BTV', 'HVN', 'MHT', 'ORH', 'PQI', 'PVD', 'PWM']);
});
