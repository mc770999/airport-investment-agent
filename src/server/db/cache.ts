import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { databaseSettings } from './config';

type Argument = string | number | readonly (string | number)[];

export const dbCache = <Args extends Argument[], Result>(name: string, read: (...args: Args) => Promise<Result>) =>
  cache((...args: Args) => unstable_cache(() => read(...args), [name, JSON.stringify(args)], { revalidate: databaseSettings.cache.lifetimeSeconds })());
