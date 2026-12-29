import { expect, test, vi } from 'vitest';
import type { YearTotal } from '@/common/types/ranking';
import { rankExpansionCandidates } from '@/server/modules/airports/service';
import { chooseWeights, scoreCandidate } from '@/server/modules/airports/utils';

const { months, yearTotals } = vi.hoisted(() => {
  const monthBefore = (back: number) => new Date(Date.UTC(2026, 7 - back)).toISOString().slice(0, 10);
  const months = Array.from({ length: 48 }, (_, back) => ({ month: monthBefore(back), year: 3 - Math.floor(back / 12), passengers: 100_000 + (47 - back) * 900 + (back % 7) * 1_300, seats: 150_000 + (back % 5) * 2_000 }));
  const yearTotals = [0, 1, 2, 3].map((year) => {
    const inYear = months.filter((month) => month.year === year);
    return { passengers: inYear.reduce((total, month) => total + month.passengers, 0), seats: inYear.reduce((total, month) => total + month.seats, 0) };
  });
  return { months, yearTotals };
});

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, fillRoutes, routeRow, trafficRows } = await import('../../../airport-traffic');
  const rows = [
    ...months.flatMap(({ month, passengers, seats }) => [
      routeRow('BOS', month, passengers - 700, seats - 900), routeRow('BOS', month, 700, 900, 'VIE'), routeRow('BOS', month, 500_000, 500_000, 'CGO', true),
    ]),
    ...months.slice(0, 47).map(({ month }) => routeRow('PWM', month, 100, 120)),
    ...months.map(({ month, year }) => routeRow('BDL', month, year === 1 ? 0 : 100, 120)),
    trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725),
  ];
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} ${fillRoutes(rows)}`) };
});

const BOSTON = { code: 'BOS', city: 'Boston, MA', gates: 110 };

test.each([[chooseWeights({})], [chooseWeights({ growth: 50 })]])('the view gives the same score as adding up the months, with weights %j', async (weights) => {
  const { candidates, firstMonth, newestMonth } = await rankExpansionCandidates({ region: 'New England', weights });
  expect(candidates.find(({ code }) => code === 'BOS')).toEqual(scoreCandidate(BOSTON, yearTotals as YearTotal[], weights));
  expect({ firstMonth, newestMonth }).toEqual({ firstMonth: '2022-09-01', newestMonth: '2026-08-01' });
});

test('47 months, a year without passengers or no row in the view make an airport incomplete', async () => {
  const { candidates, incomplete } = await rankExpansionCandidates({ region: 'New England' });
  expect(candidates.map(({ code }) => code).sort()).toEqual(['BOS', 'HVN']);
  expect(incomplete.map(({ code }) => code)).toEqual(['AUG', 'BDL', 'BGR', 'BTV', 'MHT', 'ORH', 'PQI', 'PVD', 'PWM']);
  expect(incomplete[0]).toEqual({ code: 'AUG', city: 'Augusta/Waterville, ME', gates: 1 });
});
