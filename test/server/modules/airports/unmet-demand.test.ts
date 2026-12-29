import { expect, test, vi } from 'vitest';
import { setVeryFullLimit, estimateUnmetDemand } from '@/server/modules/airports/action';
import { findClosureDuring, calculateMedian, estimateTurnedAwayPerSeat } from '@/server/modules/airports/utils';

vi.mock('@/server/db', async () => {
  const { UNMET_DEMAND } = await import('../../../unmet-demand-routes');
  return { db: await (await import('../../../database')).createTestDatabase(UNMET_DEMAND) };
});

async function answerFor(airport: string, veryFullPercent?: number) {
  const result = await estimateUnmetDemand({ airport, veryFullPercent });
  if (!result.ok) throw new Error(result.code);
  return result.data;
}

test('fuller routes turn more passengers away, and a wider spread more than a narrow one', () => {
  const [at70, at80, at90] = [0.7, 0.8, 0.9].map((filled) => estimateTurnedAwayPerSeat(filled, 0.2));
  expect(at70).toBeLessThan(at80);
  expect(at80).toBeLessThan(at90);
  for (const filled of [0.6, 0.8, 0.95]) expect(estimateTurnedAwayPerSeat(filled, 0.2)).toBeLessThan(estimateTurnedAwayPerSeat(filled, 0.35));
});

test('a fill above 95% counts as 95%, and an empty route turns nobody away', () => {
  expect(estimateTurnedAwayPerSeat(1, 0.2)).toBe(estimateTurnedAwayPerSeat(0.95, 0.2));
  expect(estimateTurnedAwayPerSeat(1.2, 0.35)).toBe(estimateTurnedAwayPerSeat(0.95, 0.35));
  expect(estimateTurnedAwayPerSeat(0.94, 0.35)).toBeLessThan(estimateTurnedAwayPerSeat(0.95, 0.35));
  expect(estimateTurnedAwayPerSeat(0, 0.35)).toBeCloseTo(0, 9);
});

test('the real numbers use only passenger flights with seats and months with 20 flights or more', async () => {
  const result = await answerFor('SFO');
  expect(result).toMatchObject({ passengers: 386_000, seats: 480_000, months: 12, firstMonth: '2025-09-01', newestMonth: '2026-08-01', fullestMonth: { month: '2026-06-01', seatsFilled: 85 } });
  expect(result.seatsFilled).toBeCloseTo(80.42, 2);
  expect(result.fullestRoutes.map(({ code, city, passengers }) => [code, city, passengers])).toEqual([['EWR', 'Newark, NJ', 108_000], ['SEA', 'Seattle, WA', 194_000]]);
});

test('the estimate is a range added up route month by route month', async () => {
  const { estimate, passengers } = await answerFor('SFO');
  const expected = (spread: number) => 12 * estimateTurnedAwayPerSeat(0.9, spread) * 10_000 + 12 * estimateTurnedAwayPerSeat(0.7, spread) * 10_000
    + 11 * estimateTurnedAwayPerSeat(0.8, spread) * 20_000 + estimateTurnedAwayPerSeat(0.9, spread) * 20_000;
  expect(estimate.passengers.low).toBeCloseTo(expected(0.2), 6);
  expect(estimate.passengers.high).toBeCloseTo(expected(0.35), 6);
  expect(estimate.share.high).toBeCloseTo((expected(0.35) / passengers) * 100, 6);
  expect(estimate.share.low).toBeLessThan(estimate.share.high);
});

test.each([[70, 100], [80, 78.24], [85, 32.64], [90, 32.64], [95, 0]])('with a limit of %i%% the very full share is %f%%', async (limit, share) => {
  const { veryFull, estimate } = await answerFor('SFO', limit);
  expect(veryFull.share).toBeCloseTo(share, 2);
  expect(veryFull.ourShare).toBeCloseTo(32.64, 2);
  expect(veryFull.usesOurs).toBe(limit === 85);
  expect(estimate).toEqual((await answerFor('SFO')).estimate);
});

test('without a new limit we use ours, and limits from 70 to 95 are allowed', async () => {
  expect(await setVeryFullLimit({})).toEqual({ ok: true, data: 85 });
  for (const percent of [70, 95]) expect(await setVeryFullLimit({ percent })).toEqual({ ok: true, data: percent });
});

test.each([69, 96, 0])('a limit of %i%% is refused', async (percent) => {
  expect(await setVeryFullLimit({ percent })).toEqual({ ok: false, code: 'VERY_FULL_LIMIT_NOT_ALLOWED', canRetry: false });
});

test('the comparison is the median of the other airports with 10 million passengers or more', async () => {
  const { comparison } = await answerFor('SFO');
  const typical = (spread: number) => calculateMedian([0.9, 0.85].map((filled) => (estimateTurnedAwayPerSeat(filled, spread) / filled) * 100));
  expect(comparison.airports).toBe(2);
  expect(comparison.share?.low).toBeCloseTo(typical(0.2)!, 6);
  expect(comparison.share?.high).toBeCloseTo(typical(0.35)!, 6);
  expect(comparison.comparedTo).toBe('lower');
  expect(await answerFor('LAX')).toMatchObject({ comparison: { airports: 1, comparedTo: 'higher' } });
});

test('the median takes the middle value', () => {
  expect([calculateMedian([3, 1, 2]), calculateMedian([4, 1, 2, 3]), calculateMedian([])]).toEqual([2, 2.5, undefined]);
});

test('the routes with the largest estimates say in how many months they are very full', async () => {
  const { topRoutes } = await answerFor('SFO');
  expect(topRoutes.map(({ code, fullMonths, months, isMostlyFull }) => [code, fullMonths, months, isMostlyFull])).toEqual([['EWR', 12, 12, true], ['SEA', 1, 12, false], ['LAX', 0, 12, false]]);
});

test('congestion is shown next to the median of the airports with delay data', async () => {
  const { delays } = await answerFor('SFO');
  expect(delays?.measures.map(({ measure, value, median: typical, comparedTo }) => [measure, value.status === 'measured' && value.value, typical, comparedTo])).toEqual([
    ['lateFlights', 30, 20, 'higher'], ['waiting', 9, 6, 'higher'], ['airTrafficDelay', 3, 2, 'higher'],
  ]);
});

test('an airport without delay data has no congestion clue, not zeros', async () => {
  expect((await answerFor('OAK')).delays).toBeUndefined();
});

test('the runway closure is a clue only for SFO and only in its months', async () => {
  expect((await answerFor('SFO')).closure).toMatchObject({ from: '2026-03-30', until: '2026-09-29' });
  expect((await answerFor('OAK')).closure).toBeUndefined();
  expect(findClosureDuring('SFO', '2024-09-01', '2025-08-01')).toBeUndefined();
  expect(findClosureDuring('SFO', '2026-10-01', '2027-09-01')).toBeUndefined();
  expect(findClosureDuring('SFO', '2025-04-01', '2026-03-01')).toBeDefined();
});

test('nearby airports are within 50 miles and have 250,000 passengers or more', async () => {
  const { nearby } = await answerFor('SFO');
  expect(nearby).toMatchObject([{ code: 'OAK', passengers: 360_000, seatsFilled: 75 }]);
  expect(Math.round(nearby![0].miles)).toBe(11);
  expect((await answerFor('LAX')).nearby).toEqual([]);
});

test.each(['HVN', 'BOS'])('%s has no usable route, so it cannot be estimated', async (airport) => {
  expect(await estimateUnmetDemand({ airport })).toEqual({ ok: false, code: 'UNMET_DEMAND_NOT_ESTIMATED', canRetry: false });
});

test('an airport we do not have is a known failure', async () => {
  expect(await estimateUnmetDemand({ airport: 'XXX' })).toEqual({ ok: false, code: 'AIRPORT_NOT_FOUND', canRetry: false });
});
