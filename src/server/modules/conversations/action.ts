'use server';
import { runAction } from '@/server/infra/run-action';
import { readVisitorId } from '@/server/infra/visitor-cookie';
import { changeVisibilitySchema, deleteConversationSchema, listConversationsSchema, openConversationSchema, openFileSchema } from './schemas';
import * as service from './service';

export const listConversations = runAction('listConversations', listConversationsSchema, async () => {
  const userId = await readVisitorId();
  return userId ? service.listConversations(userId) : [];
});

export const openConversation = runAction('openConversation', openConversationSchema, async (input) => service.openConversation({ ...input, userId: await readVisitorId() }));

export const openFile = runAction('openFile', openFileSchema, async (input) => service.openFile({ ...input, userId: await readVisitorId() }));

export const changeVisibility = runAction('changeVisibility', changeVisibilitySchema, async ({ id, visibility }) => {
  await service.changeVisibility(await readVisitorId(), id, visibility);
  return visibility;
});

export const deleteConversation = runAction('deleteConversation', deleteConversationSchema, async (id) => service.deleteConversation(await readVisitorId(), id));
