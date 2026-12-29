import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { FOLDER } from '../../../message-folder';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom } from '@/server/agent/state';

vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const offer = { title: 'How much should growth count? Ours is 25%.', choices: ['Make growth 35%', 'Make growth 50%'], openChoice: 'Another percentage' };

async function run(...inputs: object[]) {
  let step = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: convertArrayToReadableStream([
        { type: 'tool-call' as const, toolCallId: `call-${step}`, toolName: 'offerChoices', input: JSON.stringify(inputs[step++]) },
        { type: 'finish' as const, finishReason: { unified: 'tool-calls' as const, raw: undefined }, usage },
      ]),
    }),
  });
  const result = await (await createAirportAgent(model, stateFrom([]), FOLDER)).stream({ prompt: 'Make growth count more' });
  await result.consumeStream();
  return { calls: model.doStreamCalls.length, shown: (await result.steps).flatMap(({ toolResults }) => toolResults.map(({ output }) => output)) };
}

test('the choices are shown as the agent wrote them, and the agent waits for the answer', async () => {
  expect(await run(offer, offer)).toEqual({ calls: 1, shown: [{ ok: true, data: { kind: 'choices', ...offer } }] });
});

test('the open choice can be left out', async () => {
  const { title, choices } = offer;
  expect((await run({ title, choices })).shown).toEqual([{ ok: true, data: { kind: 'choices', title, choices } }]);
});

test.each([
  ['one choice', { ...offer, choices: ['35%'] }],
  ['the same choice twice', { ...offer, choices: ['35%', ' 35% '] }],
  ['no title', { ...offer, title: ' ' }],
])('a card with %s is not shown, and the agent tries again', async (_, wrong) => {
  expect(await run(wrong, offer)).toEqual({ calls: 2, shown: [{ ok: true, data: { kind: 'choices', ...offer } }] });
});
