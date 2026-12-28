import { expect, test, vi } from 'vitest';
import type { AirportFigures, AirportTraffic, DelayFigures, TrafficMonth } from '@/server/modules/airports/types';
import { expansionFigures, growthPeriod, leadersOf, measureCongestion, scoreCandidate, sumByYear, temporaryLimitOf } from '@/server/modules/airports/utils';

vi.mock('@/server/db', () => ({ db: {} }));

const figures = (code: string, growth: number, seatsFilled: number, passengersPerGate: number): AirportFigures => ({
  code, city: code, region: 'Pacific', passengers: 1_000_000, gates: 10, yearlyChanges: [0], growth, seatsFilled, passengersPerGate,
});

test('the score is the plain average of three places among the others', () => {
  const region = [figures('AAA', 3, 80, 100), figures('BBB', 2, 90, 100), figures('CCC', 1, 70, 200)];
  const scored = region.map((airport) => scoreCandidate(airport, region));
  expect(scored[0]).toMatchObject({ places: { growth: 100, seatsFilled: 50, passengersPerGate: 0 }, score: 50, scoreWithoutGates: 75, comparedWith: 2 });
  expect(scored.map((airport) => airport?.score)).toEqual([50, 50, 33]);
  expect(scoreCandidate(region[0], [region[0]])).toBeUndefined();
});

test('the leaders are the best score and all less than 10 points behind it', () => {
  expect(leadersOf([70, 80, 71, 40], (score) => score)).toEqual([80, 71]);
  expect(leadersOf([], (score: number) => score)).toEqual([]);
});

test('growth is counted from the first year after COVID, at most five years back', () => {
  const startOf = (dataUntil: string) => [growthPeriod(dataUntil).years, growthPeriod(dataUntil).yearEnds[0]];
  expect(growthPeriod('2026-08-31').yearEnds).toEqual(['2023-08-31', '2024-08-31', '2025-08-31', '2026-08-31']);
  expect(startOf('2026-08-31')).toEqual([3, '2023-08-31']);
  expect(startOf('2026-07-31')).toEqual([2, '2024-07-31']);
  expect(startOf('2027-08-31')).toEqual([4, '2023-08-31']);
  expect(startOf('2032-08-31')).toEqual([4, '2028-08-31']);
  expect(startOf('2028-02-29')).toEqual([4, '2024-02-29']);
  expect(startOf('2027-02-28')).toEqual([3, '2024-02-29']);
});

const traffic = (given: Partial<AirportTraffic> = {}): AirportTraffic => ({
  id: 1, cityAreaId: 1, flights: 1, code: 'AAA', name: 'A', city: 'A, CA', region: 'Pacific', passengers: 1331, yearlyPassengers: [1000, 1100, 1210, 1331], seats: 2662, gates: 11, forecastEnd: 0, ...given,
});

test('the three facts come from measured figures only', () => {
  const measured = expansionFigures(traffic());
  if (typeof measured === 'string') throw new Error(measured);
  expect(measured).toMatchObject({ seatsFilled: 50, passengersPerGate: 121 });
  expect([measured.growth, ...measured.yearlyChanges].map((value) => value.toFixed(6))).toEqual(Array(4).fill('10.000000'));
});

test('recent years count more in the growth, and one year of change counts fully', () => {
  const growth = (yearlyPassengers: number[]) => {
    const measured = expansionFigures(traffic({ yearlyPassengers }));
    return typeof measured === 'string' ? measured : measured.growth.toFixed(4);
  };
  expect(growth([1000, 1000, 1000, 2000])).toBe(((2 ** (3 / 6) - 1) * 100).toFixed(4));
  expect(growth([1000, 2000, 2000, 2000])).toBe(((2 ** (1 / 6) - 1) * 100).toFixed(4));
  expect(growth([1000, 1200])).toBe('20.0000');
  expect(growth([1000, 0, 1000, 2000])).toBe('noHistory');
});

test('an airport with a missing figure gets the reason instead of a guess', () => {
  expect([null, 0].map((gates) => expansionFigures(traffic({ gates })))).toEqual(['noGates', 'noGates']);
  for (const figure of ['passengers', 'seats'] as const) expect(expansionFigures(traffic({ [figure]: 0 }))).toBe('noHistory');
  expect(expansionFigures(traffic({ region: null }))).toBe('noOthers');
});

test('months are summed by calendar year, in order', () => {
  const month = (day: string, passengers: number): TrafficMonth => ({ airportId: 1, month: day, departures: 1, passengers, seats: 10, internationalPassengers: 2 });
  expect(sumByYear([month('2026-02-01', 5), month('2025-12-01', 7), month('2026-01-01', 6)])).toEqual([
    { year: 2025, firstMonth: '2025-12-01', lastMonth: '2025-12-01', departures: 1, passengers: 7, seats: 10, filled: 70, internationalPassengers: 2 },
    { year: 2026, firstMonth: '2026-01-01', lastMonth: '2026-02-01', departures: 2, passengers: 11, seats: 20, filled: 55.00000000000001, internationalPassengers: 4 },
  ]);
});

test('a runway closure counts only when it falls in the last 12 months', () => {
  expect(temporaryLimitOf('SFO', '2026-08-31')).toBeDefined();
  expect(temporaryLimitOf('SFO', '2026-02-28')).toBeUndefined();
  expect(temporaryLimitOf('SFO', '2027-08-31')).toBeDefined();
  expect(temporaryLimitOf('SFO', '2027-09-30')).toBeUndefined();
  expect(temporaryLimitOf('LAX', '2026-08-31')).toBeUndefined();
});

const delays = (code: string, extraTaxi: number, lateShare = extraTaxi, airTrafficDelay = extraTaxi): DelayFigures => ({ code, city: code, extraTaxi, lateShare, airTrafficDelay, coverage: 100 });
const hundred = Array.from({ length: 100 }, (_, i) => delays(`O${i}`, i));
const scored = (...places: [number, number, number]) => {
  const own = delays('OWN', ...places);
  const { score, level } = measureCongestion(own, [own, ...hundred]) ?? {};
  return `${score} ${level}`;
};

test('the congestion level changes at 25 and at 75', () => {
  expect([scored(24, 24, 24), scored(25, 25, 25), scored(26, 26, 26)]).toEqual(['24 low', '25 medium', '26 medium']);
  expect([scored(74, 74, 74), scored(75, 75, 75), scored(76, 76, 76)]).toEqual(['74 medium', '75 high', '76 high']);
  expect(scored(75, 75, 74)).toBe('75 high');
  expect(scored(90, 30, 0)).toBe('40 medium');
});

test('an airport with nothing to compare with gets no score', () => {
  const own = delays('OWN', 5);
  expect(measureCongestion(own, [own])).toBeUndefined();
});
