import { expect, test, vi } from 'vitest';
import { measureCongestion } from '@/server/modules/airports/congestion';
import { figuresOf, hasFigures, normalFor } from '@/server/modules/airports/figures';
import { judgeAirport, verdictOf } from '@/server/modules/airports/scoring';
import type { AirportFigures, AirportTraffic, DelayFigures } from '@/server/modules/airports/types';

vi.mock('@/server/db', () => ({ db: {} }));

const airport = (given: Partial<AirportFigures> = {}): AirportFigures => ({
  code: 'AAA', name: 'A Airport', city: 'A, CA', region: 'Pacific', sizeGroup: 'small', passengers: 1_000_000, addedPassengers: 100_000, growth: 0, recentChange: 0, seatsFilled: 0, ...given,
});
const normal = { growth: 0, recentChange: 0, seatsFilled: 0 };
const judged = (growth: number, seatsFilled: number) => {
  const { checks, closeCall, verdict } = judgeAirport(airport({ growth, seatsFilled }), normal);
  return { demand: checks.demand, closeCall, verdict };
};

test('demand passes only when both growth and seats filled are above normal', () => {
  expect(judged(0, 5)).toEqual({ demand: 'fail', closeCall: true, verdict: 'weak' });
  expect(judged(5, 0)).toEqual({ demand: 'fail', closeCall: true, verdict: 'weak' });
  expect(judged(0.001, 5)).toEqual({ demand: 'pass', closeCall: true, verdict: 'possible' });
  expect(judged(5, 0.001)).toEqual({ demand: 'pass', closeCall: true, verdict: 'possible' });
  expect(judged(-0.001, 5)).toEqual({ demand: 'fail', closeCall: true, verdict: 'weak' });
  expect(judged(5, -5)).toEqual({ demand: 'fail', closeCall: false, verdict: 'weak' });
});

test('a result is close only within 0.1 points of the cutoff', () => {
  expect(judged(0.099, 5).closeCall).toBe(true);
  expect(judged(0.1, 5).closeCall).toBe(false);
  expect(judged(0.101, 5).closeCall).toBe(false);
  expect(judged(-0.099, 5).closeCall).toBe(true);
  expect(judged(-0.1, 5).closeCall).toBe(false);
});

test('gates pass from 70% of gates in use in the daytime', () => {
  const gates = (daytimePlanes: number) => judgeAirport(airport({ gateUse: { gates: 100, daytimePlanes } }), normal).checks.gates;
  expect([gates(69), gates(70), gates(71)]).toEqual(['fail', 'pass', 'pass']);
  expect(judgeAirport(airport(), normal).checks.gates).toBe('noData');
  expect(judgeAirport(airport({ growth: 5, seatsFilled: 5, gateUse: { gates: 100, daytimePlanes: 90 } }), normal).verdict).toBe('possible');
});

test('strong needs all three checks to pass', () => {
  expect(verdictOf({ demand: 'pass', gates: 'pass', finances: 'pass' })).toBe('strong');
  expect(verdictOf({ demand: 'pass', gates: 'fail', finances: 'pass' })).toBe('possible');
  expect(verdictOf({ demand: 'pass', gates: 'pass', finances: 'fail' })).toBe('possible');
  expect(verdictOf({ demand: 'fail', gates: 'pass', finances: 'pass' })).toBe('weak');
});

test('normal is the middle of airports of the same size', () => {
  const small = (growth: number, seatsFilled: number, recentChange: number) => airport({ growth, seatsFilled, recentChange });
  const large = airport({ sizeGroup: 'large', growth: 100, seatsFilled: 100, recentChange: 100 });
  expect(normalFor(small(1, 60, 1), [small(9, 90, 3), small(1, 60, 1), small(2, 70, 8), large])).toEqual({ growth: 2, seatsFilled: 70, recentChange: 3 });
  expect(normalFor(small(1, 60, 1), [small(9, 90, 3), small(1, 60, 1), small(2, 70, 8), small(4, 80, 5), large])).toEqual({ growth: 3, seatsFilled: 75, recentChange: 4 });
});

const traffic = (passengers: number): AirportTraffic => ({
  id: 1, cityAreaId: 1, flights: 1, code: 'AAA', name: 'A', city: 'A, CA', region: 'Pacific', passengers, previousPassengers: 1, seats: 1, forecastStart: 1, forecastEnd: 1,
});

test('the size group follows the share of all passengers', () => {
  const group = (passengers: number) => figuresOf(traffic(passengers), 1_000_000).sizeGroup;
  expect([group(10_001), group(10_000), group(9999)]).toEqual(['large', 'large', 'medium']);
  expect([group(2501), group(2500), group(2499)]).toEqual(['medium', 'medium', 'small']);
  expect([group(501), group(500), group(499)]).toEqual(['small', 'small', 'nonHub']);
});

test('an airport needs every figure to be judged', () => {
  expect(hasFigures(traffic(1))).toBe(true);
  for (const figure of ['passengers', 'previousPassengers', 'seats', 'forecastStart', 'forecastEnd'] as const) expect(hasFigures({ ...traffic(1), [figure]: 0 })).toBe(false);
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
