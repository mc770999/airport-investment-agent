import { and, eq } from 'drizzle-orm';
import { expect, test, vi } from 'vitest';
import type { AirportMessage } from '@/common/types/airport-message';
import { db } from '@/server/db';
import { messages as rows } from '@/server/modules/conversations/tables';
import { shortTime } from '@/server/modules/conversations/utils';
import { changeVisibility, deleteConversation, listConversations, openConversation, prepareQuestion, saveAnswer } from '@/server/modules/conversations/service';

vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));

const NOT_FOUND = { code: 'CONVERSATION_NOT_FOUND' };
const timeZone = 'America/New_York';
const text = (id: string, value: string): AirportMessage => ({ id, role: 'assistant', parts: [{ type: 'text', text: value }] });
const keyBox = (id: string): AirportMessage => ({ id, role: 'assistant', parts: [{ type: 'data-apiKey', data: { status: 'needed' } }] });

const open = (id: string, userId?: string) => openConversation({ id, timeZone, userId });
const contents = async (id: string, userId: string) =>
  (await open(id, userId)).messages.map(({ parts }) => parts.map((part) => (part.type === 'text' ? part.text : part.type === 'data-apiKey' ? `key ${part.data.status}` : part.type)).join(' + '));

async function askAndAnswer(id: string, userId: string, question: { id: string; text: string }, answer: AirportMessage, { failed = false, providerName = undefined as string | undefined } = {}) {
  const prepared = await prepareQuestion({ id, userId, question, providerName });
  await saveAnswer(prepared, answer, { failed });
  return prepared;
}

async function startConversation() {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  await askAndAnswer(id, owner, { id: 'q1', text: 'Which airports?' }, text('a1', 'Boston'));
  return { id, owner, stranger: crypto.randomUUID() };
}

test('the owner sees the saved conversation', async () => {
  const { id, owner } = await startConversation();
  expect(await listConversations(owner)).toEqual([{ id, title: 'Which airports?', visibility: 'private' }]);
  expect(await contents(id, owner)).toEqual(['Which airports?', 'Boston']);
});

test('a stranger cannot read, continue, share or delete a private conversation', async () => {
  const { id, owner, stranger } = await startConversation();
  await expect(open(id, stranger)).rejects.toMatchObject(NOT_FOUND);
  await expect(open(id)).rejects.toMatchObject(NOT_FOUND);
  await expect(prepareQuestion({ id, userId: stranger, question: { id: 'q2', text: 'Mine now' } })).rejects.toMatchObject(NOT_FOUND);
  await expect(prepareQuestion({ id, userId: stranger, question: { id: 'q1', text: 'Changed' } })).rejects.toMatchObject(NOT_FOUND);
  await expect(changeVisibility(stranger, id, 'shared')).rejects.toMatchObject(NOT_FOUND);
  await expect(deleteConversation(stranger, id)).rejects.toMatchObject(NOT_FOUND);
  expect(await contents(id, owner)).toEqual(['Which airports?', 'Boston']);
  expect(await listConversations(stranger)).toEqual([]);
});

test('a shared conversation can only be read and copied, without the API key line', async () => {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  const stranger = crypto.randomUUID();
  await askAndAnswer(id, owner, { id: 'q1', text: 'Hi' }, { id: 'a1', role: 'assistant', parts: [{ type: 'data-apiKey', data: { status: 'saved', providerName: 'OpenAI' } }, { type: 'text', text: 'Boston' }] });
  await changeVisibility(owner, id, 'shared');
  const shared = await open(id, stranger);
  expect(shared.isOwner).toBe(false);
  expect(shared.messages[1].parts).toEqual([{ type: 'text', text: 'Boston' }]);
  expect(shared.messages.map(({ metadata }) => metadata?.actions)).toEqual([['copy'], ['copy']]);
  await expect(prepareQuestion({ id, userId: stranger, question: { id: 'q2', text: 'Hello' } })).rejects.toMatchObject(NOT_FOUND);
  await changeVisibility(owner, id, 'private');
  await expect(open(id, stranger)).rejects.toMatchObject(NOT_FOUND);
});

test('a broken address is not found', async () => {
  await expect(open('nope')).rejects.toMatchObject(NOT_FOUND);
});

test('only the last question can be edited and only the last answer can be repeated', async () => {
  const { id, owner } = await startConversation();
  await askAndAnswer(id, owner, { id: 'q2', text: 'Why?' }, text('a2', 'Growth'));
  const { messages } = await open(id, owner);
  expect(messages.map(({ metadata }) => metadata?.actions)).toEqual([['copy'], ['copy'], ['copy', 'edit'], ['copy', 'retry']]);
  expect(messages[0].metadata?.time).toMatch(/^\d\d:\d\d today$/);
  await expect(prepareQuestion({ id, userId: owner, question: { id: 'q1', text: 'Changed' } })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
});

test('a new answer replaces the old one, and the AI does not see the old one', async () => {
  const { id, owner } = await startConversation();
  const prepared = await askAndAnswer(id, owner, { id: 'q1', text: 'Which airports?' }, text('a2', 'Bangor'));
  expect(prepared.messages.map((message) => message.id)).toEqual(['q1']);
  expect(await contents(id, owner)).toEqual(['Which airports?', 'Bangor']);
});

test('an edited first question changes the title and gets a new answer', async () => {
  const { id, owner } = await startConversation();
  await askAndAnswer(id, owner, { id: 'q1', text: 'Which ones in Maine?' }, text('a2', 'Bangor'));
  expect(await contents(id, owner)).toEqual(['Which ones in Maine?', 'Bangor']);
  expect((await listConversations(owner))[0].title).toBe('Which ones in Maine?');
});

test('the old question and answer stay when the new answer fails or needs a key', async () => {
  const { id, owner } = await startConversation();
  await askAndAnswer(id, owner, { id: 'q1', text: 'Edited' }, text('a2', 'Half an ans'), { failed: true });
  await askAndAnswer(id, owner, { id: 'q1', text: 'Edited' }, keyBox('a3'));
  expect(await contents(id, owner)).toEqual(['Which airports?', 'Boston']);
  expect((await listConversations(owner))[0].title).toBe('Which airports?');
});

test('a key box becomes the "key added" line, and stays when the answer is repeated', async () => {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  const question = { id: 'q1', text: 'Hi' };
  await askAndAnswer(id, owner, question, keyBox('k1'));
  const { messages } = await prepareQuestion({ id, userId: owner, question, providerName: 'OpenAI' });
  expect(messages[1].parts).toEqual([{ type: 'data-apiKey', data: { status: 'saved', providerName: 'OpenAI' } }]);
  await askAndAnswer(id, owner, question, { ...messages[1], parts: [...messages[1].parts, { type: 'text', text: 'One' }] }, { providerName: 'OpenAI' });
  const again = await prepareQuestion({ id, userId: owner, question, providerName: 'OpenAI' });
  await saveAnswer(again, { ...again.messages[1], parts: [...again.messages[1].parts, { type: 'text', text: 'Two' }] }, { failed: false });
  expect(await contents(id, owner)).toEqual(['Hi', 'key saved + Two']);
});

const unfinishedTool = { type: 'tool-findAirports', toolCallId: 'c1', state: 'input-available', input: { region: 'Pacific' } } as AirportMessage['parts'][number];

test('a tool that was stopped is not saved, and the question can be answered again', async () => {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  await askAndAnswer(id, owner, { id: 'q1', text: 'Hi' }, { id: 'a1', role: 'assistant', parts: [{ type: 'step-start' }, unfinishedTool] }, { failed: true });
  const { messages } = await open(id, owner);
  expect(messages.map(({ metadata }) => metadata?.actions)).toEqual([['copy', 'edit', 'retry']]);
});

test('a conversation that was saved with a stopped tool works again', async () => {
  const { id, owner } = await startConversation();
  await db.update(rows).set({ parts: [{ type: 'step-start' }, unfinishedTool] }).where(and(eq(rows.conversationId, id), eq(rows.id, 'a1')));
  expect(await contents(id, owner)).toEqual(['Which airports?']);
  const { messages } = await prepareQuestion({ id, userId: owner, question: { id: 'q2', text: 'Why?' } });
  expect(messages.map((message) => message.id)).toEqual(['q1', 'q2']);
});

test('an answer that ends after the conversation was deleted is not saved', async () => {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  const prepared = await prepareQuestion({ id, userId: owner, question: { id: 'q1', text: 'Hi' } });
  await deleteConversation(owner, id);
  await saveAnswer(prepared, text('a1', 'Late'), { failed: false });
  await expect(open(id, owner)).rejects.toMatchObject(NOT_FOUND);
});

test('the time is short and follows the reader time zone', () => {
  const now = new Date('2026-12-28T03:00:00Z');
  expect(shortTime(new Date('2026-12-28T01:50:00Z'), 'UTC', now)).toBe('01:50 today');
  expect(shortTime(new Date('2026-12-27T23:50:00Z'), 'UTC', now)).toBe('yesterday');
  expect(shortTime(new Date('2026-12-27T23:50:00Z'), 'America/New_York', now)).toBe('18:50 today');
  expect(shortTime(new Date('2026-12-25T10:00:00Z'), 'UTC', now)).toBe('3 days ago');
});
