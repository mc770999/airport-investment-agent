import { createAgentUIStream } from 'ai';
import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { FOLDER } from '../../../message-folder';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom, toolsContextFrom } from '@/server/agent/state';

vi.mock('@/server/db', async () => {
  const { CONGESTION_AIRPORTS } = await import('../../../congestion-airports');
  return { db: await (await import('../../../database')).createTestDatabase(CONGESTION_AIRPORTS) };
});

type Call = [toolName: 'setCongestionWeights' | 'compareCongestion', input: object];

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const COMPARE: Call = ['compareCongestion', { firstAirport: 'LAX', secondAirport: 'SNA' }];
const AI_WEIGHTS = { lateFlights: 20, waiting: 40, airTrafficDelay: 30, takeoffsPerRunway: 10, weightsChosenByAi: true };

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
  const result = await (await createAirportAgent(model, stateFrom(messages), FOLDER)).stream({ prompt: 'Compare them' });
  await result.consumeStream();
  const results = (await result.steps).flatMap(({ toolResults }) => toolResults);
  const tables = results.flatMap((shown) => (shown.toolName === 'compareCongestion' && !shown.dynamic && shown.output.ok ? [shown.output.data] : []));
  return { outputs: results.map(({ output }) => output), tables, prompts: model.doStreamCalls.map(({ prompt }) => JSON.stringify(prompt)) };
}

const messageWith = (output: unknown, type = 'tool-setCongestionWeights') =>
  ({ id: crypto.randomUUID(), role: 'assistant', parts: [{ type, toolCallId: crypto.randomUUID(), state: 'output-available', input: {}, output }] }) as AirportMessage;

const choose = async (input: object) => messageWith((await answer([], [['setCongestionWeights', input]])).outputs[0]);
const summaryAfter = async (messages: AirportMessage[], call: Call = COMPARE) => (await answer(messages, [call])).tables[0].summary;
const OURS = 'Total score, an estimate: LAX 41 and SNA 37 out of 100, about equal.';
const RUNWAYS = 'Your weights: late flights 0%, waiting for takeoff 0%, air traffic delay 0%, and takeoffs per runway 100%.';

test('the next comparison uses the weights, also with other airports in a later message', async () => {
  const { tables } = await answer([], [['setCongestionWeights', { takeoffsPerRunway: 100 }]], [COMPARE]);
  expect(tables[0].summary).toContain(`${RUNWAYS} With our weights: LAX 41 and SNA 37. Total score, an estimate: LAX 67 and SNA 51 out of 100, higher at LAX.`);
  const later = await summaryAfter([await choose({ takeoffsPerRunway: 100 })], ['compareCongestion', { firstAirport: 'BUR', secondAirport: 'SNA' }]);
  expect(later).toContain(RUNWAYS);
});

test('the AI label stays in later answers, until the user changes the weights', async () => {
  const byAi = await choose(AI_WEIGHTS);
  expect(byAi.parts[0]).toMatchObject({ output: { data: { chosenByAi: true, text: 'Congestion weights chosen by AI: late flights 20%, waiting for takeoff 40%, air traffic delay 30%, and takeoffs per runway 10%.' } } });
  const first = await answer([byAi], [COMPARE]);
  expect(first.tables[0].summary).toContain('Weights chosen by AI: late flights 20%, waiting for takeoff 40%, air traffic delay 30%, and takeoffs per runway 10%. With our weights: LAX 41 and SNA 37. Total score, an estimate: LAX 36 and SNA 34 out of 100, about equal.');
  expect(first.tables[0].rows.slice(4).map(({ name, cells }) => [name, ...cells])).toEqual([['Total score (estimate)', '36', '34', 'About equal'], ['Score with our weights (estimate)', '41', '37', 'About equal']]);
  expect(first.tables[0].notes[2].items).toContain('The AI chose these weights. They are a suggestion and you can change them. Another run may choose different ones.');

  const changed = await summaryAfter([byAi, await choose({ waiting: 40 })]);
  expect(changed).toContain('Your weights: late flights 20%, waiting for takeoff 40%');
  expect(changed).not.toContain('chosen by AI');
});

test('no input goes back to our weights', async () => {
  const summary = await summaryAfter([await choose(AI_WEIGHTS), await choose({})]);
  expect(summary).toContain(OURS);
  expect(summary).not.toContain('weights');
});

test('compared measures that all have 0% use our weights, and the summary says so', async () => {
  const summary = await summaryAfter([await choose({ takeoffsPerRunway: 100 })], ['compareCongestion', { firstAirport: 'LAX', secondAirport: 'SNA', measures: ['waiting'] }]);
  expect(summary).toContain('The remembered weights give 0% to every compared measure, so our weights are used for them.');
  expect(summary).not.toContain('Your weights');
});

test('when both tools are called together, the comparison runs again with the new weights', async () => {
  const { tables } = await answer([], [['setCongestionWeights', { takeoffsPerRunway: 100 }], COMPARE], [COMPARE]);
  expect(tables.map(({ rows }) => rows[4].cells[0])).toEqual(['41', '67']);
});

test('refused weights change nothing, and the AI gets the reason', async () => {
  const { tables, prompts } = await answer([], [['setCongestionWeights', { waiting: 40, weightsChosenByAi: true }]], [COMPARE]);
  expect(prompts[1]).toContain('needs all four weights');
  expect(tables[0].summary).toContain(OURS);
});

test('the ranking weights and the congestion weights do not affect each other', async () => {
  const ranking = { passengersPerGate: 0, growth: 100, seatsFilled: 0, lastYear: 0 };
  const rankingMessage = messageWith({ ok: true, data: { kind: 'weights', weights: ranking, text: '' } }, 'tool-setWeights');
  expect(await summaryAfter([rankingMessage])).toContain(OURS);
  expect(stateFrom([rankingMessage])).toEqual({ weights: ranking, tables: [] });

  const congestionMessage = await choose(AI_WEIGHTS);
  expect(toolsContextFrom(stateFrom([congestionMessage])).rankCandidates).toEqual({ weights: undefined });
  expect(toolsContextFrom(stateFrom([rankingMessage, congestionMessage])).rankCandidates).toEqual({ weights: ranking });
});

test('a conversation saved before the weights were remembered can still continue', async () => {
  const question = { id: 'q', role: 'user', parts: [{ type: 'text', text: 'And now?' }] } as AirportMessage;
  const table = (await answer([], [COMPARE])).outputs[0];
  const old = { id: 'a', role: 'assistant', parts: [{ type: 'tool-compareCongestion', toolCallId: 'c', state: 'output-available', input: { firstAirport: 'LAX', secondAirport: 'SNA', weights: { waiting: 100 } }, output: table }] } as unknown as AirportMessage;
  expect(await summaryAfter([old])).toContain(OURS);
  const model = new MockLanguageModelV4({ doStream: { stream: convertArrayToReadableStream([]) } });
  for await (const _ of await createAgentUIStream({ agent: await createAirportAgent(model, stateFrom([old]), FOLDER), uiMessages: [question, old, question] })) continue;
  expect(JSON.stringify(model.doStreamCalls[0].prompt)).toContain('LAX 41 and SNA 37');
});
