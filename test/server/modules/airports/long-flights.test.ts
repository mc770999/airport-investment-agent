import { expect, test, vi } from 'vitest';
import type { FlightChoice } from '@/common/types/long-flight';
import { calculateLongFlightShare, setLongFlightRules } from '@/server/modules/airports/action';
import { chooseLongFlightRules, calculateLongFlightShare as calculate } from '@/server/modules/airports/service';

vi.mock('@/server/db', async () => {
  const { ANCHORAGE } = await import('../../../long-flight-routes');
  return { db: await (await import('../../../database')).createTestDatabase(ANCHORAGE) };
});

const answerFor = async (flights: FlightChoice, minMiles: number) => (await calculate({ airport: 'ANC', rules: { flights, minMiles } })).answer;

test.each([
  ['passenger', 2000, '15.5'], ['passenger', 2500, '10.5'], ['passenger', 3000, '3.3'], ['passenger', 3500, '0.8'], ['passenger', 4000, '0.6'],
  ['cargo', 2000, '71.8'], ['cargo', 2500, '67.3'], ['cargo', 3000, '51.2'], ['cargo', 3500, '28.8'], ['cargo', 4000, '20.6'],
  ['all', 3000, '28.9'],
] as const)('%s flights from %i miles are %s%% of the flights', async (flights, minMiles, percent) => {
  expect((await answerFor(flights, minMiles)).percent?.toFixed(1)).toBe(percent);
});

test('without rules our 3,000 miles and passenger flights are used', async () => {
  const result = await calculate({ airport: 'ANC' });
  expect(result).toMatchObject({
    airport: { code: 'ANC', city: 'Anchorage, AK' }, rules: { minMiles: 3000, flights: 'passenger' }, usesOurRules: true,
    firstMonth: '2025-09-01', newestMonth: '2026-08-01', answer: { total: 40_749, long: 1_362 },
    counts: [{ flights: 'passenger', total: 40_749, long: 1_362 }, { flights: 'cargo', total: 46_529, long: 23_830 }, { flights: 'all', total: 87_278, long: 25_192 }],
    otherLimit: { minMiles: 2500, count: { total: 40_749, long: 4_279 } },
    withoutSeatsFlights: 427, unknownDistanceFlights: 80,
  });
  expect(result.destinations).toEqual([
    { code: 'ATL', city: 'Atlanta, GA', miles: 3417, flights: 600 }, { code: 'EWR', miles: 3370, flights: 300 }, { code: 'FRA', miles: 4600, flights: 244 },
    { code: 'KOA', miles: 3000, flights: 136 }, { code: 'MCO', miles: 3830, flights: 82 },
  ]);
});

test('a route exactly on the limit counts as long, one mile more leaves it out', async () => {
  expect((await answerFor('passenger', 3000)).long - (await answerFor('passenger', 3001)).long).toBe(136);
});

test('a destination of passenger and cargo flights is added up', async () => {
  const { destinations } = await calculate({ airport: 'ANC', rules: { flights: 'all', minMiles: 2800 } });
  expect(destinations.slice(0, 2).map(({ code, flights }) => `${code} ${flights}`)).toEqual(['NRT 10430', 'ORD 10401']);
});

test('hours are turned into miles at 500 miles an hour', () => {
  expect(chooseLongFlightRules({ asked: { minHours: 5 } })).toEqual({ rules: { minMiles: 2500, flights: 'passenger' }, fromHours: 5, milesPerHour: 500 });
});

test('changing one rule keeps the other, and nothing goes back to ours', () => {
  const current = chooseLongFlightRules({ asked: { flights: 'cargo' } }).rules;
  expect(current).toEqual({ minMiles: 3000, flights: 'cargo' });
  const longer = chooseLongFlightRules({ asked: { minMiles: 4000 }, current }).rules;
  expect(longer).toEqual({ minMiles: 4000, flights: 'cargo' });
  expect(chooseLongFlightRules({ asked: { flights: 'all' }, current: longer }).rules).toEqual({ minMiles: 4000, flights: 'all' });
  expect(chooseLongFlightRules({ asked: {}, current: longer }).rules).toEqual({ minMiles: 3000, flights: 'passenger' });
});

test.each([[{ minMiles: 499 }], [{ minMiles: 9001 }], [{ minHours: 0.5 }], [{ minHours: 19 }]])('the distance %j is refused', async (asked) => {
  expect(await setLongFlightRules({ asked })).toEqual({ ok: false, code: 'LONG_FLIGHT_DISTANCE_NOT_ALLOWED', canRetry: false });
});

test.each([[{ minMiles: 500 }], [{ minMiles: 9000 }]])('the distance %j is allowed', async (asked) => {
  expect(await setLongFlightRules({ asked })).toMatchObject({ ok: true });
});

test('miles and hours together are refused', async () => {
  expect(await setLongFlightRules({ asked: { minMiles: 3000, minHours: 5 } })).toMatchObject({ ok: false, code: 'INVALID_INPUT' });
});

test('an airport we do not have is a known failure, also when it is only a destination', async () => {
  for (const airport of ['XXX', 'BET', 'NRT']) expect(await calculateLongFlightShare({ airport })).toEqual({ ok: false, code: 'AIRPORT_NOT_FOUND', canRetry: false });
});

test('an airport without flight data is missing data, not 0%', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await calculateLongFlightShare({ airport: 'djt' })).toEqual({ ok: false, code: 'AIRPORT_DATA_MISSING', canRetry: true });
});
