import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { databaseSettings } from './config';

const ONE_QUERY_PER_CONNECTION = { max_pipeline: databaseSettings.connection.maxPipelinedQueries };

const client = postgres(process.env.DATABASE_URL ?? '', { ...ONE_QUERY_PER_CONNECTION, prepare: false, max: databaseSettings.pool.maxConnections, idle_timeout: databaseSettings.connection.idleTimeoutSeconds, connect_timeout: databaseSettings.connection.connectTimeoutSeconds });

export const db = drizzle(client);
