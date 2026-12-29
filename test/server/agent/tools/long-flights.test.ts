import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { FOLDER } from '../../../message-folder';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom } from '@/server/agent/state';

vi.mock('@/server/db', async () => {
  const { ANCHORAGE } = await import('../../../long-flight-routes');
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} ${ANCHORAGE} insert into airport_traffic values ${trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8)}`) };
});

type Call = [toolName: 'setLongFlightRules' | 'longFlightShare' | 'setWeights' | 'rankCandidates', input: object];

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const SHARE: Call = ['longFlightShare', { airport: 'ANC' }];
const RANK: Call = ['rankCandidates', { region: 'New England' }];
const rules = (input: object): Call => ['setLongFlightRules', input];

async function answer(messages: AirportMessage[], ...steps: Call[][]) {
  let step = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const calls = steps[step++] ?? [];
      return {
        stream: convertArrayToReadableStream([
          ...calls.map(([toolName, input], place) => ({ type: 'tool-call' as const, toolCallId: `${step}-${place}`, toolName, input: JSON.stringify(input) })),
          { type: 'finish' as const, usage, finishReason: { unified: calls.length > 0 ? ('tool-calls' as const) : ('stop' as const), raw: undefined } },
        ]),
      };
    },
  });
  const result = await (await createAirportAgent(model, stateFrom(messages), FOLDER)).stream({ prompt: 'How many flights are long haul?' });
  await result.consumeStream();
  const results = (await result.steps).flatMap(({ toolResults }) => toolResults);
  const tables = results.flatMap((shown) => (shown.toolName === 'longFlightShare' && !shown.dynamic && shown.output.ok ? [shown.output.data] : []));
  return { outputs: results.map(({ output }) => output), tables, summaries: tables.map(({ summary }) => summary), toolChoices: model.doStreamCalls.map(({ toolChoice }) => (toolChoice?.type === 'tool' ? toolChoice.toolName : toolChoice?.type)) };
}

const messageWith = (output: unknown) => ({ id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'tool-setLongFlightRules', toolCallId: 'r', state: 'output-available', input: {}, output }] }) as AirportMessage;

const OURS = '3.3% of passenger flights from Anchorage, AK (ANC) are long flights (3,000 miles or more): 1,362 of 40,749. Months: September 2025 to August 2026.';
const WITH_CARGO = '28.9% of passenger and cargo flights from Anchorage, AK (ANC) are long flights (3,000 miles or more): 25,192 of 87,278. Months: September 2025 to August 2026. This uses your rules. With our rules (passenger flights, 3,000 miles or more) it is 3.3%.';
const FIVE_HOURS = '40.8% of passenger and cargo flights from Anchorage, AK (ANC) are long flights (2,500 miles or more): 35,593 of 87,278. Months: September 2025 to August 2026. This uses your rules. With our rules (passenger flights, 3,000 miles or more) it is 3.3%.';

test('the result shows every type of flight and marks the one that answers', async () => {
  const [table] = (await answer([], [SHARE])).tables;
  expect(table.summary).toBe(OURS);
  expect(table.columns.map(({ label }) => label)).toEqual(['Flights', 'Long flights', 'Share of long flights']);
  expect(table.rows.map(({ name, tag, cells }) => [name, tag?.label, ...cells])).toEqual([
    ['Passenger flights', 'Your answer', '40,749', '1,362', '3.3%'],
    ['Cargo flights', 'To compare', '46,529', '23,830', '51.2%'],
    ['Passenger and cargo flights', 'To compare', '87,278', '25,192', '28.9%'],
  ]);
  expect(table.notes.map(({ title, items }) => [title, items])).toEqual([
    ['Largest destinations of long flights', ['Atlanta, GA (ATL): 3,417 miles, 600 flights.', 'EWR: 3,370 miles, 300 flights.', 'FRA: 4,600 miles, 244 flights.', 'KOA: 3,000 miles, 136 flights.', 'MCO: 3,830 miles, 82 flights.']],
    ['How much the distance changes it', ['At 2,500 miles or more: 10.5% of passenger flights (4,279 of 40,749).']],
    ['Assumptions', [
      'There is no official distance for a long flight. Our 3,000 miles is our own choice.',
      'Hours are turned into miles at 500 miles an hour. Wind changes the real flight time.',
      'Flights marked as passenger flights but with no seats are not counted. Left out here: 427.',
      'Some flights marked as passenger flights have very few seats, so the passenger share may be a little high.',
      'Flights with no distance in the data stay in the total and are never counted as long. Counted here: 80.',
    ]],
    ['Sources', ['Flights: US Department of Transportation, T-100 Segment, data until August 2026.']],
  ]);
});

test('the next tool uses the rules, and each change keeps the other rule', async () => {
  const cargo = await answer([], [rules({ flights: 'all' })], [SHARE]);
  expect(cargo.outputs[0]).toMatchObject({ ok: true, data: { kind: 'longFlightRules', text: 'Long flights are 3,000 miles or more, counting passenger and cargo flights.' } });
  expect(cargo.summaries).toEqual([WITH_CARGO]);

  const hours = await answer([messageWith(cargo.outputs[0])], [rules({ minHours: 5 })], [SHARE]);
  expect(hours.outputs[0]).toMatchObject({ data: { text: 'Long flights are 2,500 miles or more (5 hours at 500 miles an hour), counting passenger and cargo flights.' } });
  expect(hours.summaries).toEqual([FIVE_HOURS]);
});

test('the rules stay for the next message, until the user goes back to ours', async () => {
  const chosen = messageWith((await answer([], [rules({ flights: 'all' })])).outputs[0]);
  expect((await answer([chosen], [SHARE])).summaries).toEqual([WITH_CARGO]);

  const failed = messageWith({ ok: false, code: 'UNEXPECTED', canRetry: true });
  expect((await answer([chosen, failed], [SHARE])).summaries).toEqual([WITH_CARGO]);

  const back = await answer([chosen], [rules({})], [SHARE]);
  expect(back.summaries).toEqual([OURS]);
  expect((await answer([chosen, messageWith(back.outputs[0])], [SHARE])).summaries).toEqual([OURS]);
});

test('when both tools are called together, the share is calculated again with the new rules', async () => {
  const { summaries, toolChoices } = await answer([], [rules({ flights: 'all' }), SHARE], [SHARE]);
  expect(summaries).toEqual([OURS, WITH_CARGO]);
  expect(toolChoices).toEqual(['auto', 'longFlightShare', 'auto']);
});

test('when weights and rules change together, both results are calculated again', async () => {
  const { toolChoices, summaries } = await answer([], [['setWeights', { growth: 50 }], rules({ flights: 'all' }), RANK, SHARE], [RANK], [SHARE]);
  expect(toolChoices).toEqual(['auto', 'rankCandidates', 'longFlightShare', 'auto']);
  expect(summaries).toEqual([OURS, WITH_CARGO]);
});

test('a refused distance changes nothing and nothing is calculated again', async () => {
  const { outputs, summaries, toolChoices } = await answer([], [rules({ minMiles: 100 }), SHARE]);
  expect(outputs[0]).toMatchObject({ ok: false, code: 'LONG_FLIGHT_DISTANCE_NOT_ALLOWED' });
  expect(summaries).toEqual([OURS]);
  expect(toolChoices).toEqual(['auto', 'auto']);
});
