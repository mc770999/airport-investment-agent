import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

const MIGRATIONS = `${import.meta.dirname}/../src/server/db/migrations`;

export async function createTestDatabase(startData = '') {
  const client = new PGlite();
  for (const file of readdirSync(MIGRATIONS).sort()) await client.exec(readFileSync(`${MIGRATIONS}/${file}`, 'utf8'));
  await client.exec(startData);
  await client.exec('set role airport_app');
  return drizzle(client);
}
