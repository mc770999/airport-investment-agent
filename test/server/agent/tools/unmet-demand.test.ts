import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { FOLDER } from '../../../message-folder';
import type { AirportMessage } from '@/common/types/airport-message';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom } from '@/server/agent/state';

vi.mock('@/server/db', async () => {
  const { UNMET_DEMAND } = await import('../../../unmet-demand-routes');
  return { db: await (await import('../../../database')).createTestDatabase(UNMET_DEMAND) };
});

type Call = [toolName: 'setVeryFullLimit' | 'unmetDemand', input: object];

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const DEMAND: Call = ['unmetDemand', { airport: 'SFO' }];
const limit = (input: object): Call => ['setVeryFullLimit', input];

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
  const result = await (await createAirportAgent(model, stateFrom(messages), FOLDER)).stream({ prompt: 'What is the unmet demand at SFO?' });
  await result.consumeStream();
  const results = (await result.steps).flatMap(({ toolResults }) => toolResults);
  const tables = results.flatMap((shown) => (shown.toolName === 'unmetDemand' && !shown.dynamic && shown.output.ok ? [shown.output.data] : []));
  return { outputs: results.map(({ output }) => output), tables, toolChoices: model.doStreamCalls.map(({ toolChoice }) => (toolChoice?.type === 'tool' ? toolChoice.toolName : toolChoice?.type)) };
}

const messageWith = (type: string, output: unknown) => ({ id: crypto.randomUUID(), role: 'assistant', parts: [{ type, toolCallId: 'r', state: 'output-available', input: {}, output }] }) as AirportMessage;
const limitMessage = (output: unknown) => messageWith('tool-setVeryFullLimit', output);
const veryFullRow = async (messages: AirportMessage[], ...steps: Call[][]) => (await answer(messages, ...steps)).tables.map(({ rows }) => [rows[2].name, ...rows[2].cells]);

const OURS = [['Passengers in very full months of a route (85% or more)', '32.6%', '—']];
const THEIRS = [['Passengers in very full months of a route (80% or more)', '78.2%', 'With our 85%: 32.6%']];

test('the result gives the real numbers, then the estimate as a rough model result, then the clues', async () => {
  const [table] = (await answer([], [DEMAND])).tables;
  expect(table.summary).toMatch(/^San Francisco, CA \(SFO\) filled 80\.4% of its seats.*Estimate: about [\d,]+ to [\d,]+ passengers a year.*can be lower or higher.*took another flight\. That is lower than at a typical large airport.*clues, not proof\.$/);
  expect(table.rows.map(({ tag }) => tag?.label)).toEqual(['Real number', 'Real number', 'Real number', 'Estimate', 'Estimate']);
  expect(table.notes.map(({ title }) => title)).toEqual(['Fullest large routes (real numbers)', 'Clue: routes with the largest estimates', 'Clue: congestion', 'Clue: runway closure', 'Clue: nearby airports', 'Assumptions', 'Limits', 'Sources']);
  expect(JSON.stringify(table)).not.toMatch(/lost passengers(?!\.)/);
  expect(JSON.stringify(table)).not.toMatch(/upper limit/i);
});

test('clues that do not apply are left out or say there is no data', async () => {
  const [table] = (await answer([], [['unmetDemand', { airport: 'OAK' }]])).tables;
  const notes = Object.fromEntries(table.notes.map(({ title, items }) => [title, items]));
  expect(notes['Clue: congestion']).toEqual(['There is no delay data for this airport, so congestion is not known.']);
  expect(notes['Clue: runway closure']).toBeUndefined();
  expect(notes['Fullest large routes (real numbers)']).toHaveLength(1);
});

test('the user’s limit is used at once, kept for later messages, and ours is shown next to it', async () => {
  const changed = await answer([], [limit({ percent: 80 })], [DEMAND]);
  expect(changed.outputs[0]).toMatchObject({ ok: true, data: { kind: 'veryFullLimit', percent: 80, text: 'Very full means 80% of the seats or more.' } });
  expect(changed.tables[0].summary).toContain('With our 85% it is 32.6%. The limit does not change the estimate.');
  const chosen = limitMessage(changed.outputs[0]);
  expect(await veryFullRow([chosen], [DEMAND])).toEqual(THEIRS);

  const back = await answer([chosen], [limit({})], [DEMAND]);
  expect(back.tables[0].rows[2].cells).toEqual(['32.6%', '—']);
  expect(await veryFullRow([chosen, limitMessage(back.outputs[0])], [DEMAND])).toEqual(OURS);
});

test('a refused limit changes nothing and nothing is calculated again', async () => {
  const { outputs, tables, toolChoices } = await answer([], [limit({ percent: 60 }), DEMAND]);
  expect(outputs[0]).toMatchObject({ ok: false, code: 'VERY_FULL_LIMIT_NOT_ALLOWED' });
  expect(tables[0].rows[2].cells).toEqual(['32.6%', '—']);
  expect(toolChoices).toEqual(['auto', 'auto']);
});

test('when both tools are called together, the answer is calculated again with the new limit', async () => {
  const { tables, toolChoices } = await answer([], [limit({ percent: 80 }), DEMAND], [DEMAND]);
  expect(toolChoices).toEqual(['auto', 'unmetDemand', 'auto']);
  expect(tables.map(({ rows }) => rows[2].cells[0])).toEqual(['32.6%', '78.2%']);
});

test('a conversation saved before question 4 uses our limit', async () => {
  const old = messageWith('tool-setLongFlightRules', { ok: true, data: { kind: 'longFlightRules', rules: { minMiles: 2500, flights: 'all' }, text: 'x' } });
  expect(stateFrom([old]).veryFullPercent).toBeUndefined();
  expect(await veryFullRow([old], [DEMAND])).toEqual(OURS);
});
