import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { jar } from '../../../cookies';
import { OPENAI_KEY } from '../../../fake-keys';
import { files, storage } from '../../../storage';
import { POST } from '@/app/api/chat/route';
import type { FileResult } from '@/common/schemas/tool-result-schema';
import { changeVisibility, deleteConversation, openConversation, openFile } from '@/server/modules/conversations/action';

const provider = vi.hoisted(() => ({ model: undefined as unknown, saves: [] as Promise<unknown>[] }));

vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));
vi.mock('@/server/infra/storage', async () => await import('../../../storage'));
vi.mock('next/headers', async () => await import('../../../cookies'));
vi.mock('next/server', () => ({ after: (work: () => Promise<unknown>) => provider.saves.push(work()) }));
vi.mock('@/server/infra/ai/models', () => ({ createModel: () => provider.model }));

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const table = (name: string) => ({ toolName: 'createTableFile', input: { name, type: 'csv', columns: ['Airport', 'Score'], rows: [['Boston', 71]] } });
const report = (name: string) => ({ toolName: 'createReportFile', input: { name, type: 'md', markdown: '# Boston' } });

function creating(...calls: { toolName: string; input: object }[]) {
  let step = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: step++ === 0
        ? convertArrayToReadableStream([...calls.map(({ toolName, input }, i) => ({ type: 'tool-call' as const, toolCallId: `c${i}`, toolName, input: JSON.stringify(input) })), { type: 'finish' as const, finishReason: { unified: 'tool-calls' as const, raw: undefined }, usage }])
        : convertArrayToReadableStream([{ type: 'text-start' as const, id: 't' }, { type: 'text-delta' as const, id: 't', delta: 'Done' }, { type: 'text-end' as const, id: 't' }, { type: 'finish' as const, finishReason: { unified: 'stop' as const, raw: undefined }, usage }]),
    }),
  });
}

async function ask(id: string, model: unknown, questionId = 'q1') {
  provider.model = model;
  const answer = await POST(new Request('http://localhost/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, question: { id: questionId, text: 'Make files' } }) }));
  const body = await answer.text();
  await Promise.all(provider.saves);
  return body;
}

async function savedFiles(id: string) {
  const opened = await openConversation({ id });
  if (!opened.ok) throw new Error(opened.code);
  return opened.data.messages.flatMap((message) =>
    message.parts.flatMap((part) => ('output' in part && part.output && 'data' in (part.output as object) ? [{ savedIn: message.id, file: (part.output as { data: FileResult }).data }] : [])));
}

const leaveAsStranger = () => jar.delete('visitor-id');

beforeEach(() => {
  jar.clear();
  files.clear();
  storage.failing = false;
  provider.saves.length = 0;
  jar.set('api-key-openai', OPENAI_KEY);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

test('several files of one answer are saved in the folder of the conversation and the message', async () => {
  const id = crypto.randomUUID();
  await ask(id, creating(table('Top airports'), table('Top airports'), report('Résumé: ../Boston.md')));
  const saved = await savedFiles(id);
  expect(saved.map(({ file }) => file.name)).toEqual(['top-airports.csv', 'top-airports.csv', 'r-sum-boston.md']);
  expect([...files.keys()].sort()).toEqual(saved.map(({ savedIn, file }) => `${id}/${savedIn}/${file.storedName}`).sort());
  expect(new Set(saved.map(({ savedIn }) => savedIn)).size).toBe(1);
});

test('only the owner can download a file, or anyone while the conversation is shared', async () => {
  const id = crypto.randomUUID();
  await ask(id, creating(table('Scores')));
  const [{ file: { messageId, storedName } }] = await savedFiles(id);
  const file = { id, messageId, storedName };
  const owner = jar.get('visitor-id')!;

  expect(await openFile(file)).toMatchObject({ ok: true, data: expect.stringContaining('download=scores.csv') });
  leaveAsStranger();
  expect(await openFile(file)).toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
  jar.set('visitor-id', owner);
  await changeVisibility({ id, visibility: 'shared' });
  leaveAsStranger();
  expect(await openFile(file)).toMatchObject({ ok: true });
  jar.set('visitor-id', owner);
  await changeVisibility({ id, visibility: 'private' });
  leaveAsStranger();
  expect(await openFile(file)).toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
});

test('a file of another conversation or a path outside the folder cannot be opened', async () => {
  const mine = crypto.randomUUID();
  const other = crypto.randomUUID();
  await ask(other, creating(table('Secret')));
  const [{ file: { messageId, storedName } }] = await savedFiles(other);
  leaveAsStranger();
  await ask(mine, creating(table('Mine')));
  expect(await openFile({ id: mine, messageId, storedName })).toMatchObject({ code: 'FILE_NOT_FOUND' });
  expect(await openFile({ id: mine, messageId: '..', storedName })).toMatchObject({ code: 'INVALID_INPUT' });
  expect(await openFile({ id: mine, messageId, storedName: `../../${other}/${messageId}/${storedName}` })).toMatchObject({ code: 'INVALID_INPUT' });
});

test('answering again replaces the files, and keeps files of other messages', async () => {
  const id = crypto.randomUUID();
  await ask(id, creating(table('First')), 'q1');
  await ask(id, creating(table('Old')), 'q2');
  await ask(id, creating(table('New')), 'q2');
  expect((await savedFiles(id)).map(({ file }) => file.name)).toEqual(['first.csv', 'new.csv']);
  expect(files.size).toBe(2);
});

test('answering again also replaces files when the message keeps its id because of an API key line', async () => {
  const id = crypto.randomUUID();
  jar.delete('api-key-openai');
  await ask(id, undefined);
  jar.set('api-key-openai', OPENAI_KEY);
  await ask(id, creating(table('Old')));
  const [{ savedIn }] = await savedFiles(id);
  await ask(id, creating(table('New')));
  const saved = await savedFiles(id);
  expect(saved.map(({ savedIn: message, file }) => [message, file.name])).toEqual([[savedIn, 'new.csv']]);
  expect([...files.keys()]).toEqual([`${id}/${savedIn}/${saved[0].file.storedName}`]);
});

test('when answering again fails, the old files stay and the new ones are removed', async () => {
  const id = crypto.randomUUID();
  await ask(id, creating(table('Good')));
  const before = [...files.keys()];
  let step = 0;
  const first = creating(table('Bad'));
  await ask(id, new MockLanguageModelV4({ doStream: async (options) => { if (step++ > 0) throw new Error('stopped'); return first.doStream(options); } }));
  expect([...files.keys()]).toEqual(before);
});

test('deleting a conversation deletes its files, and nothing is deleted when the storage does not answer', async () => {
  const id = crypto.randomUUID();
  await ask(id, creating(table('One')), 'q1');
  await ask(id, creating(report('Two')), 'q2');
  storage.failing = true;
  expect(await deleteConversation(id)).toMatchObject({ ok: false });
  storage.failing = false;
  expect((await savedFiles(id)).length).toBe(2);
  expect(await deleteConversation(id)).toMatchObject({ ok: true });
  expect(files.size).toBe(0);
});

test('a file that cannot be saved gives a code, without details of the storage', async () => {
  storage.failing = true;
  const body = await ask(crypto.randomUUID(), creating(table('Lost')));
  expect(body).toContain('FILE_NOT_SAVED');
  expect(body).not.toContain('internal detail');
});
