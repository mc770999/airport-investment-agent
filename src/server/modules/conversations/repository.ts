import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { AirportMessage } from '@/common/types/airport-message';
import type { Visibility } from '@/common/types/conversation';
import { db } from '@/server/db';
import { conversations, messages, users } from '@/server/db/tables';
import { conversationSettings } from './config';

const ownedBy = (userId: string, id: string) => and(eq(conversations.id, id), eq(conversations.userId, userId));

export const findUserConversations = (userId: string) =>
  db
    .select({ id: conversations.id, title: conversations.title, visibility: conversations.visibility })
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt))
    .limit(conversationSettings.list.maxConversations);

export async function findConversation(id: string) {
  const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
  return conversation;
}

export async function findMessages(conversationId: string): Promise<(AirportMessage & { createdAt: Date })[]> {
  return db
    .select({ id: messages.id, role: messages.role, parts: messages.parts, createdAt: messages.createdAt })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.position));
}

export async function createConversation({ id, userId, title }: { id: string; userId: string; title: string }) {
  await db.insert(users).values({ id: userId }).onConflictDoUpdate({ target: users.id, set: { lastSeenAt: sql`now()` } });
  const created = await db.insert(conversations).values({ id, userId, title }).onConflictDoNothing().returning({ id: conversations.id });
  return created.length > 0;
}

export const saveChange = (conversationId: string, { title, removedIds, changed }: { title: string; removedIds: string[]; changed: AirportMessage[] }) =>
  db.transaction(async (save) => {
    if (removedIds.length > 0) await save.delete(messages).where(and(eq(messages.conversationId, conversationId), inArray(messages.id, removedIds)));
    if (changed.length > 0) {
      const rows = changed.map(({ id, role, parts }) => ({ conversationId, id, role: role === 'user' ? ('user' as const) : ('assistant' as const), parts }));
      await save.insert(messages).values(rows).onConflictDoUpdate({ target: [messages.conversationId, messages.id], set: { parts: sql`excluded.parts` } });
    }
    await save.update(conversations).set({ title, updatedAt: sql`now()` }).where(eq(conversations.id, conversationId));
  });

export async function updateVisibility(userId: string, id: string, visibility: Visibility) {
  const updated = await db.update(conversations).set({ visibility }).where(ownedBy(userId, id)).returning({ id: conversations.id });
  return updated.length > 0;
}

export async function deleteConversation(userId: string, id: string) {
  const deleted = await db.delete(conversations).where(ownedBy(userId, id)).returning({ id: conversations.id });
  return deleted.length > 0;
}
