import { expect, test } from 'vitest';
import { REGIONS } from '@/server/db/seed-data';

test('the seed has the nine Census regions with every state and Washington DC once', () => {
  const codes = Object.values(REGIONS).flatMap((states) => Object.keys(states));
  expect(Object.keys(REGIONS)).toHaveLength(9);
  expect(codes).toHaveLength(51);
  expect(new Set(codes).size).toBe(51);
  expect(Object.keys(REGIONS['New England']).sort()).toEqual(['CT', 'MA', 'ME', 'NH', 'RI', 'VT']);
});
