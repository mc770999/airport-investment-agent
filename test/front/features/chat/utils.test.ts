import { afterEach, expect, test, vi } from 'vitest';
import { shortTime } from '@/front/features/chat/utils';

afterEach(() => vi.unstubAllEnvs());

test.each([
  ['Asia/Jerusalem', '2026-12-28T18:07:00Z', '20:07 today'],
  ['America/New_York', '2026-12-28T18:07:00Z', '13:07 today'],
  ['Asia/Jerusalem', '2026-12-27T21:30:00Z', 'yesterday'],
  ['America/New_York', '2026-12-28T05:30:00Z', '00:30 today'],
  ['America/New_York', '2026-12-28T04:30:00Z', 'yesterday'],
  ['UTC', '2026-12-25T10:00:00Z', '3 days ago'],
])('in %s a message from %s shows as %s', (timeZone, sentAt, shown) => {
  vi.stubEnv('TZ', timeZone);
  expect(shortTime(new Date(sentAt), new Date('2026-12-28T20:00:00Z'))).toBe(shown);
});

test('the day the clocks change still counts as one day', () => {
  vi.stubEnv('TZ', 'America/New_York');
  expect(shortTime(new Date('2026-03-08T16:00:00Z'), new Date('2026-03-09T16:00:00Z'))).toBe('yesterday');
});
