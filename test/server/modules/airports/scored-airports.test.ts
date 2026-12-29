import { expect, test, vi } from 'vitest';
import { rankExpansionCandidates } from '@/server/modules/airports/service';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const traffic = ['BOS', 'ACK', 'JFK', 'OLD'].map((code) => trafficRows(code, [12_000, 12_000, 12_000, 12_000], 0.8));
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${traffic.join(', ')}`) };
});

test('only open airports in New England with a known gate count are scored', async () => {
  const { candidates, incomplete } = await rankExpansionCandidates({ region: 'New England' });
  expect(candidates.map(({ code, city, gates }) => ({ code, city, gates }))).toEqual([{ code: 'BOS', city: 'Boston, MA', gates: 110 }]);
  expect(incomplete.map(({ code }) => code)).toEqual(['AUG', 'BDL', 'BGR', 'BTV', 'HVN', 'MHT', 'ORH', 'PQI', 'PVD', 'PWM']);
});

test('another region scores its own airports, with the same scales', async () => {
  const [boston] = (await rankExpansionCandidates({ region: 'New England' })).candidates;
  const { region, candidates, incomplete } = await rankExpansionCandidates({ region: 'Middle Atlantic' });
  expect({ region, codes: candidates.map(({ code }) => code), incomplete }).toEqual({ region: 'Middle Atlantic', codes: ['JFK'], incomplete: [] });
  expect(candidates[0].points.growth).toBe(boston.points.growth);
});
