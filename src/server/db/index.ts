import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const ONE_QUERY_PER_CONNECTION = { max_pipeline: 1 };

const client = postgres(process.env.DATABASE_URL ?? '', { ...ONE_QUERY_PER_CONNECTION, prepare: false, max: 5, idle_timeout: 300, connect_timeout: 10 });

export const db = drizzle(client);
