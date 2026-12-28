import { expect, test } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { describeHiddenParts } from '@/server/agent/hidden-parts';

const question: AirportMessage = { id: 'q1', role: 'user', parts: [{ type: 'text', text: 'Which airports?' }] };
const saved: AirportMessage['parts'][number] = { type: 'data-apiKey', data: { status: 'saved', providerName: 'OpenAI' } };
const needed: AirportMessage['parts'][number] = { type: 'data-apiKey', data: { status: 'needed' } };

test('the AI gets no key part, only a note on the question that a key was added', () => {
  const visible = describeHiddenParts([question, { id: 'a1', role: 'assistant', parts: [saved, { type: 'text', text: 'Boston' }] }]);
  expect(visible.flatMap(({ parts }) => parts.map(({ type }) => type))).toEqual(['text', 'text', 'text']);
  expect(visible[0].parts[1]).toMatchObject({ type: 'text', text: expect.stringContaining('You cannot see the key') });
  expect(JSON.stringify(visible)).not.toContain('OpenAI');
  expect(question.parts).toHaveLength(1);
});

test('a message with only a key box is left out', () => {
  expect(describeHiddenParts([question, { id: 'a1', role: 'assistant', parts: [needed] }])).toEqual([question]);
});
