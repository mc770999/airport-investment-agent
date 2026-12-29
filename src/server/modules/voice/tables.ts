import { date, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

export const voiceUses = pgTable(
  'voice_uses',
  { day: date('day').notNull(), visitor: text('visitor').notNull(), uses: integer('uses').notNull().default(1) },
  (table) => [primaryKey({ columns: [table.day, table.visitor] })],
);
