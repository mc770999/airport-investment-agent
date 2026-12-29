import { date, index, integer, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';

export const voiceUses = pgTable(
  'voice_uses',
  { day: date('day').notNull(), visitor: text('visitor').notNull(), userId: uuid('user_id').notNull(), uses: integer('uses').notNull().default(1) },
  (table) => [primaryKey({ columns: [table.day, table.visitor, table.userId] }), index('voice_uses_by_user').on(table.userId)],
);
