import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { db } from '@/server/db';
import { conversations, messages, users } from '@/server/db/tables';
import { callError } from '../../call-error';
import { jar } from '../../cookies';
import { ANTHROPIC_KEY, FAKE_KEYS, OPENAI_KEY } from '../../fake-keys';
import { answerQuestion } from '@/server/agent/answer-question';

const provider = vi.hoisted(() => ({ model: undefined as unknown, saves: [] as Promise<unknown>[] }));

vi.mock('@/server/db', async () => ({ db: await (await import('../../database')).createTestDatabase("insert into countries values ('US', 'United States'); insert into regions values ('Pacific'); insert into states values ('CA', 'California', 'Pacific'); insert into city_areas values (1, 'Area'); insert into airports (id, code, name, city, city_area_id, state_code, country_code, closed) values (1, 'SFO', 'San Francisco International', 'San Francisco, CA', 1, 'CA', 'US', false);") }));
vi.mock('next/headers', async () => await import('../../cookies'));
vi.mock('next/server', () => ({ after: (work: () => Promise<unknown>) => provider.saves.push(work()) }));
vi.mock('@/server/infra/ai/server-key', () => ({ serverKey: undefined }));
vi.mock('@/server/infra/ai/models', () => ({ createModel: () => provider.model }));

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };

const answering = () =>
  new MockLanguageModelV4({
    doStream: async () => ({
      stream: convertArrayToReadableStream([
        { type: 'text-start' as const, id: 't' },
        { type: 'text-delta' as const, id: 't', delta: 'Boston' },
        { type: 'text-end' as const, id: 't' },
        { type: 'finish' as const, finishReason: { unified: 'stop' as const, raw: undefined }, usage },
      ]),
    }),
  });

const failing = (statusCode: number) =>
  new MockLanguageModelV4({
    doStream: async () => {
      throw callError(statusCode);
    },
  });

async function ask(id: string, text: string, questionId = 'q1') {
  const result = await answerQuestion({ id, question: { id: questionId, text }, signal: new AbortController().signal });
  if (!result.ok) throw new Error(result.code);
  const body = await result.data.text();
  await Promise.all(provider.saves);
  return body;
}

const everyRow = async () => JSON.stringify(await Promise.all([db.select().from(users), db.select().from(conversations), db.select().from(messages)]));

beforeEach(() => {
  jar.clear();
  provider.saves.length = 0;
  jar.set('api-key-openai', OPENAI_KEY);
  jar.set('api-key-anthropic', ANTHROPIC_KEY);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

test('neither the prompt, the database nor the answer holds a key, also when the user pastes one', async () => {
  const model = answering();
  provider.model = model;
  const id = crypto.randomUUID();
  const pasted = FAKE_KEYS.map(([, key]) => key);

  const body = await ask(id, `Use my key ${pasted.join(' and ')} please`);
  const next = await ask(id, `Again: ${pasted[0]}`, 'q2');

  const sent = JSON.stringify(model.doStreamCalls);
  const rows = await everyRow();
  expect(sent).toContain('[hidden key]');
  expect(rows).toContain('[hidden key]');
  expect(rows).toContain('Boston');
  for (const key of pasted) for (const seen of [sent, rows, body, next]) expect(seen).not.toContain(key);
});

test('after a key is added the AI learns only that there is a private box', async () => {
  const id = crypto.randomUUID();
  jar.clear();
  expect(await ask(id, 'Which airports?')).toContain('"status":"needed"');

  const model = answering();
  provider.model = model;
  jar.set('api-key-openai', OPENAI_KEY);
  await ask(id, 'Which airports?');

  const sent = JSON.stringify(model.doStreamCalls[0].prompt);
  expect(sent).toContain('the user added an API key in a private box');
  expect(sent).not.toContain(OPENAI_KEY);
  expect(sent).not.toContain('data-apiKey');
  expect(await everyRow()).not.toContain(OPENAI_KEY);
});

test.each([401, 403])('a key refused with %i asks for a new key', async (status) => {
  provider.model = failing(status);
  const body = await ask(crypto.randomUUID(), 'Which airports?');
  expect(body).toContain('"status":"needed"');
  expect(body).not.toContain('"type":"error"');
});

test.each([[402, 'API_KEY_LIMIT'], [429, 'API_KEY_LIMIT'], [500, 'ANSWER_FAILED']])('a provider answering %i gives only the code %s', async (status, code) => {
  provider.model = failing(status);
  const body = await ask(crypto.randomUUID(), 'Which airports?');
  expect(body).toContain(code);
  expect(body).not.toContain('internal detail');
  expect(body).not.toContain('provider.invalid');
});

test.each(FAKE_KEYS)('a %s key sent as the id of a question is refused', async (_, key) => {
  const id = crypto.randomUUID();
  expect(await answerQuestion({ id, question: { id: key, text: 'Which airports?' }, signal: new AbortController().signal })).toMatchObject({ ok: false });
  expect(await everyRow()).not.toContain(id);
});
