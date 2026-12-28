import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { databaseSettings } from './config';

const ONE_QUERY_PER_CONNECTION = { max_pipeline: databaseSettings.connection.maxPipelinedQueries };

const client = postgres(process.env.DATABASE_URL ?? '', { ...ONE_QUERY_PER_CONNECTION, prepare: false, max: databaseSettings.pool.maxConnections, idle_timeout: databaseSettings.connection.idleTimeoutSeconds, connect_timeout: databaseSettings.connection.connectTimeoutSeconds });

export const db = drizzle(client);

export async function withLoader<Result>(work: (loader: Pick<typeof db, 'transaction'>) => Promise<Result>) {
  const url = process.env.DATABASE_LOADER_URL;
  if (!url) throw new Error('DATABASE_LOADER_URL is missing');
  const loader = postgres(url, { ...ONE_QUERY_PER_CONNECTION, prepare: false, max: 1, connect_timeout: databaseSettings.connection.connectTimeoutSeconds });
  try {
    return await work(drizzle(loader));
  } finally {
    await loader.end();
  }
}
