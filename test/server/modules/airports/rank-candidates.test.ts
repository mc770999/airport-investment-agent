import { expect, test, vi } from 'vitest';
import { chosenWeightsSchema } from '@/common/schemas/weights-schema';
import { rankExpansionCandidates } from '@/server/modules/airports/service';
import { chooseWeights } from '@/server/modules/airports/utils';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, fillRoutes, routeRow, trafficRows } = await import('../../../airport-traffic');
  const rows = [
    trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8), trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725),
    trafficRows('AUG', [24_000, 18_000, 12_000, 6000], 0.4), routeRow('PWM', '2026-08-01', 100, 120), routeRow('BOS', '2022-08-01', 99000000, 99000000), routeRow('XXX', '2026-08-01', 1, 1),
  ];
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} ${fillRoutes(rows)}`) };
});

const scoresOf = ({ candidates }: Awaited<ReturnType<typeof rankExpansionCandidates>>) => candidates.map(({ code, score }) => `${code} ${score}`);

test('the score adds the points of the four facts on fixed scales', async () => {
  const { candidates, firstMonth, newestMonth, usesOurWeights, leaders } = await rankExpansionCandidates({ region: 'New England' });
  const [first, second, last] = candidates;
  expect(candidates.map(({ code }) => code)).toEqual(['HVN', 'BOS', 'AUG']);

  expect(first.figures.passengersPerGate).toBeCloseTo(240_000);
  expect(first.figures.lastYear).toBeCloseTo(20);
  expect(first.points.passengersPerGate).toBe(40);
  expect(first.points.growth).toBe(25);
  expect(first.points.seatsFilled).toBeCloseTo(10, 1);
  expect(first.points.lastYear).toBe(15);
  expect(first.score).toBe(90);

  expect(second.figures.growth).toBeCloseTo((1.1 ** (1 / 3) - 1) * 100);
  expect(second.points.passengersPerGate).toBeCloseTo(36);
  expect(second.points.lastYear).toBeCloseTo(15);
  expect(second.score).toBe(75);

  expect(last.points).toMatchObject({ growth: 0, seatsFilled: 0, lastYear: 0 });
  expect(last.score).toBe(1);
  expect({ firstMonth, newestMonth, usesOurWeights, leaders: leaders.map(({ code }) => code) }).toEqual({ firstMonth: '2022-09-01', newestMonth: '2026-08-01', usesOurWeights: true, leaders: ['HVN'] });
});

test('an airport with missing months is named and not scored', async () => {
  const { incomplete, candidates } = await rankExpansionCandidates({ region: 'New England' });
  expect(incomplete.map(({ code }) => code)).toContain('PWM');
  expect(candidates.map(({ code }) => code)).not.toContain('PWM');
});

test('the real passengers and seats come with the score', async () => {
  const { candidates } = await rankExpansionCandidates({ region: 'New England' });
  const boston = candidates.find(({ code }) => code === 'BOS');
  expect(boston?.traffic).toEqual({ firstYear: { passengers: 18_000_000, seats: 22_500_000 }, yearBefore: { passengers: 18_000_000, seats: 22_500_000 }, thisYear: { passengers: 19_800_000, seats: 24_750_000 } });
});

test('with 0% on passengers per gate, the other three facts share the 100 points', async () => {
  expect(scoresOf(await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({ passengersPerGate: 0 }) })).slice(0, 2)).toEqual(['HVN 83', 'BOS 65']);
});

test('a small gate count also gives the score with more gates', async () => {
  const [first, second] = (await rankExpansionCandidates({ region: 'New England' })).candidates;
  expect(first.scoreWithMoreGates).toBe(79);
  expect(second.scoreWithMoreGates).toBeUndefined();
});

test('the user can choose weights, and the others share the rest like ours', async () => {
  const { weights, usesOurWeights, candidates, bestWithOurWeights } = await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({ growth: 50 }) });
  expect(weights.growth).toBe(50);
  expect(weights.passengersPerGate).toBeCloseTo((50 * 40) / 75);
  expect(weights.seatsFilled).toBeCloseTo((50 * 20) / 75);
  expect(weights.lastYear).toBeCloseTo(10);
  expect(usesOurWeights).toBe(false);
  expect(candidates.find(({ code }) => code === 'BOS')).toMatchObject({ score: 61, scoreWithOurWeights: 75 });
  expect(bestWithOurWeights?.code).toBe('HVN');

  expect(scoresOf(await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({ growth: 100 }) }))).toEqual(['HVN 100', 'BOS 32', 'AUG 0']);
  expect(scoresOf(await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({ passengersPerGate: 40, growth: 25, seatsFilled: 20, lastYear: 15 }) }))).toEqual(scoresOf(await rankExpansionCandidates({ region: 'New England' })));
  expect((await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({}) })).usesOurWeights).toBe(true);
});

test('rounding never gives a weight below 0', () => {
  expect(chooseWeights({ passengersPerGate: 33.3, growth: 33.3, seatsFilled: 33.4 }).lastYear).toBeGreaterThanOrEqual(0);
});

test.each([[{ growth: 101 }], [{ growth: -1 }], [{ growth: 60, seatsFilled: 60 }], [{ passengersPerGate: 40, growth: 40, seatsFilled: 40, lastYear: 40 }], [{ passengersPerGate: 0, growth: 0, seatsFilled: 0, lastYear: 0 }]])('weights %j are refused', (weights) => {
  expect(chosenWeightsSchema.safeParse(weights).success).toBe(false);
});
