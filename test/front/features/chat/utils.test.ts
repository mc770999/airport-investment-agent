import { afterEach, expect, test, vi } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { hasShownPart, partsInShownOrder, sendOnEnter, shortTime, waitsForAnswer } from '@/front/features/chat/utils';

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

test('an answer counts as started only when there is something to show', () => {
  const started = (...parts: AirportMessage['parts']) => hasShownPart({ id: 'a', role: 'assistant', parts });
  expect(started()).toBe(false);
  expect(started({ type: 'step-start' }, { type: 'text', text: '' })).toBe(false);
  expect(started({ type: 'step-start' }, { type: 'text', text: 'Boston' })).toBe(true);
});

test('files are shown after everything else in the answer, in the order they were made', () => {
  const file = (name: string) => ({ type: 'tool-createFile', toolCallId: name, state: 'output-available', input: {}, output: { ok: true, data: { kind: 'file', messageId: 'a', storedName: name, name, details: '' } } });
  const failed = { type: 'tool-createFile', toolCallId: 'failed', state: 'output-available', input: {}, output: { ok: false, code: 'UNEXPECTED' } };
  const parts = [file('one.csv'), failed, file('two.pdf'), { type: 'text', text: 'Done' }] as AirportMessage['parts'];
  expect(partsInShownOrder({ id: 'a', role: 'assistant', parts }).map(({ key }) => key)).toEqual([1, 3, 0, 2]);
});

test('the waiting line shows until the newest answer has something to show, and never for an old empty answer', () => {
  const question = (id: string): AirportMessage => ({ id, role: 'user', parts: [{ type: 'text', text: 'Why?' }] });
  const answer = (id: string, text: string): AirportMessage => ({ id, role: 'assistant', parts: [{ type: 'step-start' }, { type: 'text', text }] });
  const afterEmpty = [question('q1'), answer('a1', ''), question('q2')];
  expect(waitsForAnswer(afterEmpty, 'ready')).toBe(false);
  expect(waitsForAnswer(afterEmpty, 'submitted')).toBe(true);
  expect(waitsForAnswer([...afterEmpty, answer('a2', '')], 'streaming')).toBe(true);
  expect(waitsForAnswer([...afterEmpty, answer('a2', 'Because')], 'streaming')).toBe(false);
  expect(waitsForAnswer([...afterEmpty, answer('a2', '')], 'error')).toBe(false);
});

test.each([
  ['Enter', false, false, 1],
  ['Enter', true, false, 0],
  ['Enter', false, true, 0],
  ['a', false, false, 0],
])('the key %s with shift %s while composing %s sends %i times', (key, shiftKey, isComposing, sends) => {
  const requestSubmit = vi.fn();
  const preventDefault = vi.fn();
  sendOnEnter({ key, shiftKey, nativeEvent: { isComposing }, preventDefault, currentTarget: { form: { requestSubmit } } } as never);
  expect(requestSubmit).toHaveBeenCalledTimes(sends);
  expect(preventDefault).toHaveBeenCalledTimes(sends);
});
