import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { createAgentUIStream } from 'ai';
import { FOLDER } from '../../../message-folder';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom } from '@/server/agent/state';

vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const rows = [trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8), trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725)];
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${rows.join(', ')}`) };
});

type Call = [toolName: 'setWeights' | 'rankCandidates', input: object];

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const RANK: Call = ['rankCandidates', { region: 'New England' }];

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
  const result = await (await createAirportAgent(model, stateFrom(messages), FOLDER)).stream({ prompt: 'Which airports?' });
  await result.consumeStream();
  const results = (await result.steps).flatMap(({ toolResults }) => toolResults);
  const outputs = results.map(({ output }) => output);
  const bostonScores = results.flatMap((shown) => (shown.toolName === 'rankCandidates' && !shown.dynamic && shown.output.ok ? [shown.output.data.rows.find(({ name }) => name.includes('BOS'))?.cells[6]] : []));
  return { outputs, bostonScores, prompts: model.doStreamCalls.map(({ prompt }) => JSON.stringify(prompt)), toolChoices: model.doStreamCalls.map(({ toolChoice }) => toolChoice) };
}

const messageWith = (output: unknown) => ({ id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'tool-setWeights', toolCallId: 'w', state: 'output-available', input: {}, output }] }) as AirportMessage;

test('the next tool uses the weights, and the AI does not send them again', async () => {
  const { outputs, bostonScores } = await answer([], [['setWeights', { growth: 50 }]], [RANK]);
  expect(outputs[0]).toMatchObject({ ok: true, data: { kind: 'weights', text: 'Weights: passengers per gate 26.7%, growth a year 50%, seats filled 13.3%, and last 12 months 10%.' } });
  expect(bostonScores).toEqual(['61']);
});

test('without chosen weights ours are used', async () => {
  expect((await answer([], [RANK])).bostonScores).toEqual(['75']);
});

test('the weights stay for the next message, until the user goes back to ours', async () => {
  const chosen = messageWith((await answer([], [['setWeights', { growth: 50 }]])).outputs[0]);
  expect((await answer([chosen], [RANK])).bostonScores).toEqual(['61']);

  const failed = messageWith({ ok: false, code: 'UNEXPECTED', canRetry: true });
  expect((await answer([chosen, failed], [RANK])).bostonScores).toEqual(['61']);

  const back = await answer([chosen], [['setWeights', {}]], [RANK]);
  expect(back.bostonScores).toEqual(['75']);
  expect((await answer([chosen, messageWith(back.outputs[0])], [RANK])).bostonScores).toEqual(['75']);
});

test('two answers at the same time do not share weights', async () => {
  const [changed, ours] = await Promise.all([answer([], [['setWeights', { growth: 50 }]], [RANK]), answer([], [RANK], [RANK])]);
  expect([changed.bostonScores, ours.bostonScores]).toEqual([['61'], ['75', '75']]);
});

test('when both tools are called together, the ranking runs again with the new weights', async () => {
  const { bostonScores, toolChoices } = await answer([], [['setWeights', { growth: 50 }], RANK], [RANK]);
  expect(bostonScores).toEqual(['75', '61']);
  expect(toolChoices).toEqual([{ type: 'auto' }, { type: 'tool', toolName: 'rankCandidates' }, { type: 'auto' }]);
});

test('refused weights change nothing, and the AI gets the reason', async () => {
  const { bostonScores, prompts } = await answer([], [['setWeights', { growth: 60, seatsFilled: 60 }]], [RANK]);
  expect(prompts[1]).toContain('they cannot add up to more than 100');
  expect(bostonScores).toEqual(['75']);
});

test('a conversation saved before the tool had a region can still continue', async () => {
  const { outputs } = await answer([], [RANK]);
  const question = { id: 'q', role: 'user', parts: [{ type: 'text', text: 'And now?' }] } as AirportMessage;
  const old = { id: 'a', role: 'assistant', parts: [{ type: 'tool-rankCandidates', toolCallId: 'r', state: 'output-available', input: {}, output: outputs[0] }] } as unknown as AirportMessage;
  const model = new MockLanguageModelV4({ doStream: { stream: convertArrayToReadableStream([]) } });
  for await (const _ of await createAgentUIStream({ agent: await createAirportAgent(model, stateFrom([]), FOLDER), uiMessages: [question, old, question] })) continue;
  expect(JSON.stringify(model.doStreamCalls[0].prompt)).toContain('Boston, MA (BOS) 75');
});
