import { expect, test } from 'vitest';
import { findOrThrow } from '@/front/lib/find-or-throw';

test('missing data is an error, not an empty value', () => {
  expect(findOrThrow([0, 1], (value) => value === 0)).toBe(0);
  expect(() => findOrThrow([1, 2], (value) => value === 3)).toThrow('Data that must exist is missing');
});
