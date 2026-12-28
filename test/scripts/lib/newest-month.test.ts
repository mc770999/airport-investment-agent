import { expect, test } from 'vitest';
import { withoutMonth } from '../../../scripts/lib/newest-month';

test('airports without the newest month are named, with their share', () => {
  const rows = [{ airportCode: 'BOS', month: '2026-08-01' }, { airportCode: 'BOS', month: '2026-07-01' }, { airportCode: 'HVN', month: '2026-07-01' }];
  expect(withoutMonth(['BOS', 'HVN', 'AUG'], rows)).toEqual({ newestMonth: '2026-08-01', late: ['HVN', 'AUG'], latePercent: expect.closeTo(66.7, 1) });
});
