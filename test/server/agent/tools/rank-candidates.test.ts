import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { z } from 'zod';
import { FOLDER } from '../../../message-folder';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { agentSettings } from '@/server/agent/config';
import { agentInstructions } from '@/server/agent/instructions';
import { stateFrom } from '@/server/agent/state';
import { rankCandidatesTool } from '@/server/agent/tools/rank-candidates';
import { candidatesTable } from '@/server/agent/tools/candidates-table';
import { listRegions, rankExpansionCandidates } from '@/server/modules/airports/service';
import { db } from '@/server/db';
import { states } from '@/server/modules/airports/tables';
import { chooseWeights, buildLongFlightSettings, listScoringRules, buildVeryFullSettings } from '@/server/modules/airports/utils';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const rows = [trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8), trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725)];
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${rows.join(', ')}`) };
});

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const call = (id: string, input: object) => ({
  stream: convertArrayToReadableStream([
    { type: 'tool-call' as const, toolCallId: id, toolName: 'rankCandidates', input: JSON.stringify(input) },
    { type: 'finish' as const, usage, finishReason: { unified: 'tool-calls' as const, raw: undefined } },
  ]),
});

test('the result says why each airport has its score', async () => {
  const { summary, columns, rows, notes } = candidatesTable(await rankExpansionCandidates({ region: 'New England' }));
  expect(summary).toBe('Highest score of the 2 airports scored in New England, out of 100: New Haven, CT (HVN) 90. Next: Boston, MA (BOS) 75.');
  expect(columns.map(({ label }) => label)).toEqual([
    'Boarding passengers a year', 'Growth a year', 'Seats filled', 'Last 12 months', 'Gates (estimate)', 'Passengers per gate (estimate)', 'Score (estimate)',
  ]);
  expect(rows[1].cells).toEqual(['19,800,000', '+3.2%', '80%', '+10%', '110', '180,000', '75']);
  expect(rows[1].reasons).toEqual([
    'Real number. Growth: from 18,000,000 to 19,800,000 passengers a year in 3 years, +3.2% a year. 8.1 of 25 points, because 0% or less gives none and +10% or more gives all.',
    'Real number. Seats filled: 19,800,000 passengers on 24,750,000 seats, 80%. 16 of 20 points, because 60% or less gives none and 85% or more gives all.',
    'Real number. Last 12 months: from 18,000,000 to 19,800,000 passengers, +10%. 15 of 15 points, because -5% or less gives none and +10% or more gives all.',
    'Estimate. Passengers per gate: 19,800,000 passengers on about 110 gates, 180,000 each. 36 of 40 points, because 0 gives none and 200,000 or more gives all.',
    'Estimate. Score 75 = 36 + 8.1 + 16 + 15, for passengers per gate, growth, seats filled and the last 12 months, rounded.',
  ]);
  expect(rows[0].reasons.at(-1)).toBe('Check first: the gate count is only 3. With 2 more gates the score would be 79.');
  expect(JSON.stringify(notes)).toContain('Passengers per gate, 40% of the score: from 0 (no points) to 200,000 (all points).');
});

test('with other weights both scores are shown', async () => {
  const { summary, columns, rows } = candidatesTable(await rankExpansionCandidates({ region: 'New England', weights: chooseWeights({ growth: 50 }) }));
  expect(summary).toContain('This uses your weights: passengers per gate 26.7%, growth a year 50%, seats filled 13.3%, and last 12 months 10%. With our weights the highest is New Haven, CT (HVN), with 90.');
  expect(columns.at(-1)?.label).toBe('With our weights (estimate)');
  expect([rows[1].cells[6], rows[1].cells.at(-1)]).toEqual(['61', '75']);
});

test('the AI knows our weights', () => {
  expect(agentInstructions(listScoringRules(), buildLongFlightSettings(), buildVeryFullSettings())).toContain('passengers per gate 40%, growth a year 25%, seats filled 20%, last 12 months 15%');
});

test('an AI that always wants a tool still ends with a text in the last step', async () => {
  const conclusion = {
    stream: convertArrayToReadableStream([
      { type: 'text-start' as const, id: 'text' }, { type: 'text-delta' as const, id: 'text', delta: 'New Haven leads.' }, { type: 'text-end' as const, id: 'text' },
      { type: 'finish' as const, usage, finishReason: { unified: 'stop' as const, raw: undefined } },
    ]),
  };
  const model = new MockLanguageModelV4({ doStream: async ({ toolChoice }) => (toolChoice?.type === 'none' ? conclusion : call(crypto.randomUUID(), { region: 'New England' })) });
  const result = await (await createAirportAgent(model, stateFrom([]), FOLDER)).stream({ prompt: 'Loop' });
  expect(await result.text).toBe('New Haven leads.');
  expect(model.doStreamCalls.map(({ toolChoice }) => toolChoice?.type)).toEqual([...Array(agentSettings.answer.maxSteps - 1).fill('auto'), 'none']);
});

test('the AI cannot continue after the last step', async () => {
  const model = new MockLanguageModelV4({ doStream: async () => call(crypto.randomUUID(), { region: 'New England' }) });
  await (await (await createAirportAgent(model, stateFrom([]), FOLDER)).stream({ prompt: 'Loop' })).consumeStream();
  expect(model.doStreamCalls).toHaveLength(agentSettings.answer.maxSteps);
});

test('the AI can choose exactly the regions in the database, and knows their states', async () => {
  const saved = Map.groupBy((await db.select().from(states)).filter(({ region }) => region), ({ region }) => region);
  const { inputSchema } = rankCandidatesTool(await listRegions());
  const shown = z.toJSONSchema(inputSchema as z.ZodType);
  expect(saved.size).toBe(9);
  expect(shown).toMatchObject({ properties: { region: { enum: [...saved.keys()].sort() } } });
  for (const [region, inRegion] of saved) expect(JSON.stringify(shown)).toContain(`${region}: ${inRegion.map(({ code }) => code).sort().join(' ')}.`);
});
