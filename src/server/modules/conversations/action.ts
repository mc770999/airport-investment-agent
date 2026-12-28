'use server';
import { z } from 'zod';
import { runAction } from '@/server/infra/run-action';
import { readVisitorId } from '@/server/infra/visitor-cookie';
import { conversationId, fileInput, openInput, visibilityInput } from './schemas';
import * as service from './service';

export const listConversations = runAction('listConversations', z.void(), async () => {
  const userId = await readVisitorId();
  return userId ? service.listConversations(userId) : [];
});

export const openConversation = runAction('openConversation', openInput, async (input) => service.openConversation({ ...input, userId: await readVisitorId() }));

export const openFile = runAction('openFile', fileInput, async (input) => service.openFile({ ...input, userId: await readVisitorId() }));

export const changeVisibility = runAction('changeVisibility', visibilityInput, async ({ id, visibility }) => {
  await service.changeVisibility(await readVisitorId(), id, visibility);
  return visibility;
});

export const deleteConversation = runAction('deleteConversation', conversationId, async (id) => service.deleteConversation(await readVisitorId(), id));
