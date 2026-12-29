import { expect, test } from 'vitest';
import { findAirportsWithoutNewestMonth, subtractMonths } from '@/server/modules/airports/utils';

test('airports without the newest month are named, with their share', () => {
  const rows = [{ airportCode: 'BOS', month: '2026-08-01', passengers: 1, seats: 1 }, { airportCode: 'BOS', month: '2026-07-01', passengers: 1, seats: 1 }, { airportCode: 'HVN', month: '2026-07-01', passengers: 1, seats: 1 }];
  expect(findAirportsWithoutNewestMonth(['BOS', 'HVN', 'AUG'], rows)).toEqual({ newestMonth: '2026-08-01', late: ['HVN', 'AUG'], latePercent: expect.closeTo(66.7, 1) });
});

test('going back some months also works over a new year', () => {
  expect(subtractMonths('2026-08-01', 2)).toBe('2026-06-01');
  expect(subtractMonths('2027-01-01', 2)).toBe('2026-11-01');
});
