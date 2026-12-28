import { bigint, index, json, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { AirportMessage } from '@/common/types/airport-message';
import type { Visibility } from '@/common/schemas/conversation-schema';

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  createdAt,
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
});

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    visibility: text('visibility').$type<Visibility>().notNull().default('private'),
    createdAt,
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('conversations_by_user').on(table.userId, table.updatedAt.desc())],
);

export const messages = pgTable(
  'messages',
  {
    conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    position: bigint('position', { mode: 'number' }).generatedAlwaysAsIdentity(),
    role: text('role').$type<'user' | 'assistant'>().notNull(),
    parts: json('parts').$type<AirportMessage['parts']>().notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.conversationId, table.id] })],
);
