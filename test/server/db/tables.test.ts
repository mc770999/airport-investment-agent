import { is, sql } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { expect, test } from 'vitest';
import * as airportTables from '@/server/modules/airports/tables';
import * as conversationTables from '@/server/modules/conversations/tables';
import * as voiceTables from '@/server/modules/voice/tables';
import { createTestDatabase } from '../../database';

const db = await createTestDatabase();

test('every table in the code is the same as the table the migrations create', async () => {
  const { rows: columns } = await db.execute<{ table: string; line: string }>(sql`
    select c.relname as table, concat_ws(' ', a.attname, format_type(a.atttypid, a.atttypmod), case when a.attnotnull then 'required' else 'optional' end) as line
    from pg_attribute a join pg_class c on c.oid = a.attrelid where c.relkind = 'r' and c.relnamespace = 'public'::regnamespace and a.attnum > 0 and not a.attisdropped`);
  const { rows: indexes } = await db.execute<{ table: string; line: string }>(sql`select tablename as table, indexname as line from pg_indexes where schemaname = 'public' and indexname not like '%_pkey' and tablename in (select tablename from pg_tables where schemaname = 'public')`);

  const inDatabase = [...columns, ...indexes].map(({ table, line }) => `${table}: ${line}`);
  const inCode = [...Object.values(airportTables), ...Object.values(conversationTables), ...Object.values(voiceTables)].filter((table) => is(table, PgTable)).flatMap((table) => {
    const config = getTableConfig(table);
    const inPrimaryKey = new Set(config.primaryKeys.flatMap((key) => key.columns.map(({ name }) => name)));
    const lines = config.columns.map((column) => `${column.name} ${column.getSQLType()} ${column.notNull || inPrimaryKey.has(column.name) ? 'required' : 'optional'}`);
    return [...lines, ...config.indexes.map((index) => index.config.name)].map((line) => `${config.name}: ${line}`);
  });
  expect(inCode.sort()).toEqual(inDatabase.sort());
});
