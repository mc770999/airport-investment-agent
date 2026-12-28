import { expect, test } from 'vitest';
import { airportSettings } from '@/server/modules/airports/config';
import { estimateRoutes, turnedAwayPerSeat } from '@/server/modules/airports/unmet-demand';

const AT_AVERAGE_DEMAND = 1 / Math.sqrt(2 * Math.PI);
const { lowShare: low, highShare: high } = airportSettings.demandSwing;

test('when demand equals the seats, the people turned away follow the normal curve', () => {
  expect(turnedAwayPerSeat(1 - 0.2 * AT_AVERAGE_DEMAND, 0.2)).toBeCloseTo(0.2 * AT_AVERAGE_DEMAND, 5);
  expect(turnedAwayPerSeat(1 - 0.35 * AT_AVERAGE_DEMAND, 0.35)).toBeCloseTo(0.35 * AT_AVERAGE_DEMAND, 5);
});

test('empty planes turn nobody away, and 95% full planes turn many away', () => {
  expect(turnedAwayPerSeat(0, low)).toBeCloseTo(0, 9);
  expect(turnedAwayPerSeat(0, high)).toBeCloseTo(0, 9);
  expect(turnedAwayPerSeat(0.95, low)).toBeCloseTo(0.137, 2);
  expect(turnedAwayPerSeat(0.95, high)).toBeCloseTo(0.524, 2);
});

test('above 95% full the estimate stays the same, and stays a range', () => {
  for (const filled of [0.96, 1, 1.2, 1.5, 2]) {
    expect(turnedAwayPerSeat(filled, low)).toBe(turnedAwayPerSeat(0.95, low));
    expect(turnedAwayPerSeat(filled, high)).toBe(turnedAwayPerSeat(0.95, high));
  }
  expect(turnedAwayPerSeat(2, high)).toBeGreaterThan(turnedAwayPerSeat(2, low) + 0.3);
});

test('the estimate never goes down as planes get fuller', () => {
  for (const swing of [low, high]) {
    const values = Array.from({ length: 201 }, (_, percent) => turnedAwayPerSeat(percent / 100, swing));
    values.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(values[i] - 1e-9));
  }
});

const month = (code: string, passengers: number, seats: number, departures: number) => ({ code, city: code, passengers, seats, departures });

test('routes add up their months and leave out months with few flights or no seats', () => {
  const full = Math.round(100_000 * (1 - 0.35 * AT_AVERAGE_DEMAND));
  const routes = estimateRoutes([month('AAA', full, 100_000, 20), month('AAA', full, 100_000, 20), month('AAA', 900, 1000, 19), month('BBB', 0, 0, 40), month('CCC', 500, 1000, 20)]);
  expect(routes.map(({ code }) => code)).toEqual(['AAA', 'CCC']);
  expect(routes[0]).toMatchObject({ passengers: 2 * full, seats: 200_000, departures: 40 });
  expect(routes[0].turnedAway.high).toBeCloseTo(2 * 13_963, -1);
  expect(routes[0].turnedAway.low).toBeLessThan(routes[0].turnedAway.high);
});
