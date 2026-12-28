import { expect, test, vi } from 'vitest';
import { REGIONS } from '@/common/data/regions';
import messages from '@/common/messages/en.json';
import { db } from '@/server/db';
import { rankCandidates } from '@/server/modules/airports/service';
import { states } from '@/server/modules/airports/tables';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const traffic = ['BOS', 'ACK', 'JFK', 'OLD'].map((code) => trafficRows(code, [12_000, 12_000, 12_000, 12_000], 0.8));
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${traffic.join(', ')}`) };
});

test('only open airports in New England with a known gate count are scored', async () => {
  const { candidates, incomplete } = await rankCandidates({ region: 'New England' });
  expect(candidates.map(({ code, city, gates }) => ({ code, city, gates }))).toEqual([{ code: 'BOS', city: 'Boston, MA', gates: 110 }]);
  expect(incomplete.map(({ code }) => code)).toEqual(['AUG', 'BDL', 'BGR', 'BTV', 'HVN', 'MHT', 'ORH', 'PQI', 'PVD', 'PWM']);
});

test('another region scores its own airports, with the same scales', async () => {
  const [boston] = (await rankCandidates({ region: 'New England' })).candidates;
  const { region, candidates, incomplete } = await rankCandidates({ region: 'Middle Atlantic' });
  expect({ region, codes: candidates.map(({ code }) => code), incomplete }).toEqual({ region: 'Middle Atlantic', codes: ['JFK'], incomplete: [] });
  expect(candidates[0].points.growth).toBe(boston.points.growth);
});

test('the AI can choose exactly the regions in the database, and knows their states', async () => {
  const saved = Map.groupBy((await db.select().from(states)).filter(({ region }) => region), ({ region }) => region);
  expect([...saved.keys()].sort()).toEqual([...REGIONS].sort());
  const described = messages.tools.rankCandidates.input.region;
  for (const [region, inRegion] of saved) expect(described).toContain(`${region}: ${inRegion.map(({ code }) => code).sort().join(' ')}.`);
});
