import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { AGENT_INSTRUCTIONS } from '@/server/agent/instructions';
import { presentCandidates } from '@/server/agent/tools/present-candidates';
import { rankCandidates } from '@/server/modules/airports/public';

vi.mock('@/server/db', async () => {
  const { trafficRows } = await import('../../../airport-traffic');
  const rows = [trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8), trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725)];
  return { db: await (await import('../../../database')).createTestDatabase(`insert into airport_traffic values ${rows.join(', ')}`) };
});

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const call = (id: string, input: object) => ({
  stream: convertArrayToReadableStream([
    { type: 'tool-call' as const, toolCallId: id, toolName: 'rankCandidates', input: JSON.stringify(input) },
    { type: 'finish' as const, usage, finishReason: { unified: 'tool-calls' as const, raw: undefined } },
  ]),
});

test('the result says why each airport has its score', async () => {
  const { summary, columns, rows, notes } = presentCandidates(await rankCandidates({}));
  expect(summary).toBe('Highest score of the 2 airports scored in New England, out of 100: New Haven, CT (HVN) 90. Next: Boston, MA (BOS) 75.');
  expect(columns.map(({ label }) => label)).toEqual(['Score', 'Passengers per gate', 'Growth a year', 'Seats filled', 'Last 12 months', 'Gates', 'Boarding passengers a year']);
  expect(rows[1].cells).toEqual(['75', '180,000', '+3.2%', '80%', '+10%', '110', '19,800,000']);
  expect(rows[1].reasons).toEqual([
    'Score 75 = 36 + 8.1 + 16 + 15, one part for each fact below, rounded.',
    'Passengers per gate: 180,000 a year, on 110 gates. 36 of 40 points, because 0 gives none and 200,000 or more gives all.',
    'Growth: +3.2% a year. 8.1 of 25 points, because 0% or less gives none and +10% or more gives all.',
    'Seats filled: 80%. 16 of 20 points, because 60% or less gives none and 85% or more gives all.',
    'Last 12 months: +10%. 15 of 15 points, because -5% or less gives none and +10% or more gives all.',
  ]);
  expect(rows[0].reasons.at(-1)).toBe('Check first: the gate count is only 3. With 2 more gates the score would be 79.');
  expect(JSON.stringify(notes)).toContain('Passengers per gate, 40% of the score: from 0 (no points) to 200,000 (all points).');
});

test('with other weights both scores are shown', async () => {
  const { summary, columns, rows } = presentCandidates(await rankCandidates({ weights: { growth: 50 } }));
  expect(summary).toContain('This uses your weights: passengers per gate 26.7%, growth a year 50%, seats filled 13.3%, and last 12 months 10%. With our weights the highest is New Haven, CT (HVN), with 90.');
  expect(columns[1].label).toBe('With our weights');
  expect(rows[1].cells.slice(0, 2)).toEqual(['61', '75']);
});

test('the AI knows our weights, and refused weights go back to it with the reason', async () => {
  expect(AGENT_INSTRUCTIONS).toContain('passengers per gate 40%, growth a year 25%, seats filled 20%, last 12 months 15%');
  const model = new MockLanguageModelV4({ doStream: [call('1', { weights: { growth: 60, seatsFilled: 60 } }), call('2', { weights: { growth: 60 } }), { stream: convertArrayToReadableStream([]) }] });
  await (await (await createAirportAgent(model)).stream({ prompt: 'Which airports?' })).consumeStream({ onError: () => undefined });
  const [, afterMistake, afterResult] = model.doStreamCalls.map(({ prompt }) => JSON.stringify(prompt));
  expect(afterMistake).toContain('they cannot add up to more than 100');
  expect(afterResult).toContain('growth a year 60%');
});

test('the AI cannot keep calling the tool forever', async () => {
  const model = new MockLanguageModelV4({ doStream: async () => call(crypto.randomUUID(), {}) });
  await (await (await createAirportAgent(model)).stream({ prompt: 'Loop' })).consumeStream();
  expect(model.doStreamCalls).toHaveLength(5);
});
