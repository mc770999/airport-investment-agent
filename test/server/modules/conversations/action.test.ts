import { beforeEach, expect, test, vi } from 'vitest';
import { jar } from '../../../cookies';
import { changeVisibility, deleteConversation, listConversations, openConversation } from '@/server/modules/conversations/action';
import { createConversation, findConversation } from '@/server/modules/conversations/repository';
import { prepareQuestion } from '@/server/modules/conversations/service';

vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));
vi.mock('next/headers', async () => await import('../../../cookies'));

const NOT_FOUND = { ok: false, code: 'CONVERSATION_NOT_FOUND' };
const visitAs = (userId: string) => jar.set('visitor-id', userId);

async function startConversation(text = 'Which airports?') {
  const id = crypto.randomUUID();
  const owner = crypto.randomUUID();
  await prepareQuestion({ id, userId: owner, question: { id: 'q1', text } });
  visitAs(owner);
  return { id, owner, stranger: crypto.randomUUID() };
}

beforeEach(() => jar.clear());

test('the owner can list, open, share and delete', async () => {
  const { id } = await startConversation();
  expect(await listConversations()).toMatchObject({ ok: true, data: [{ id, visibility: 'private' }] });
  expect(await openConversation({ id })).toMatchObject({ ok: true, data: { isOwner: true } });
  expect(await changeVisibility({ id, visibility: 'shared' })).toEqual({ ok: true, data: 'shared' });
  expect(await deleteConversation(id)).toMatchObject({ ok: true });
  expect(await findConversation(id)).toBeUndefined();
});

test.each([['another visitor', true], ['no cookie', false], ['a broken cookie', 'broken']])('%s cannot reach a private conversation', async (_, visitor) => {
  const { id, owner, stranger } = await startConversation();
  jar.clear();
  if (visitor) visitAs(visitor === 'broken' ? 'not-an-id' : stranger);
  const claimed = { id, userId: owner };

  expect(await listConversations()).toEqual({ ok: true, data: [] });
  expect(await openConversation(claimed)).toMatchObject(NOT_FOUND);
  expect(await changeVisibility({ id, visibility: 'shared' })).toMatchObject(NOT_FOUND);
  expect(await deleteConversation(id)).toMatchObject(NOT_FOUND);
  expect(await findConversation(id)).toMatchObject({ userId: owner, visibility: 'private' });
});

test('a long first question gives a title of 200 characters', async () => {
  const { id } = await startConversation('a'.repeat(500));
  expect((await findConversation(id)).title).toBe('a'.repeat(200));
});

test('an id that already exists is not taken over', async () => {
  const { id, owner, stranger } = await startConversation();
  expect(await createConversation({ id, userId: stranger, title: 'Mine now' })).toBe(false);
  expect(await findConversation(id)).toMatchObject({ userId: owner, title: 'Which airports?' });
});

test('when two visitors start the same id at once, only one gets it', async () => {
  const id = crypto.randomUUID();
  const results = await Promise.allSettled([1, 2].map(() => prepareQuestion({ id, userId: crypto.randomUUID(), question: { id: 'q1', text: 'Hi' } })));
  expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
});

test('a broken id is refused before the service runs', async () => {
  const refused = { ok: false, code: 'INVALID_INPUT' };
  expect(await openConversation({ id: 'nope' })).toMatchObject(refused);
  expect(await changeVisibility({ id: 'nope', visibility: 'shared' })).toMatchObject(refused);
  expect(await deleteConversation('nope')).toMatchObject(refused);
});
