import 'server-only';
import { getTableName, type Table } from 'drizzle-orm';
import { revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { databaseSettings } from './config';

type Argument = string | number | readonly (string | number)[];

export const dbCache = <Args extends Argument[], Result>(read: (...args: Args) => Promise<Result>, key: string, tables: Table[]) =>
  cache((...args: Args) =>
    unstable_cache(() => read(...args), [key, JSON.stringify(args)], { tags: tables.map((table) => getTableName(table)), revalidate: databaseSettings.cache.lifetimeSeconds })(),
  );

export const revalidateDbCache = (tableNames: string[]) => tableNames.forEach((name) => revalidateTag(name, { expire: 0 }));
