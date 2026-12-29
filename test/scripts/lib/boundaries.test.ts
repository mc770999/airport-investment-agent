import { expect, test } from 'vitest';
import { findProblems } from '../../../scripts/lib/boundaries.ts';

const problemsOf = (files: Record<string, string>) => findProblems(new Map(Object.entries(files)));
const importOf = (to: string) => `import { x } from '@/${to.startsWith('src/') ? to.slice(4) : `../${to}`}';`.replace(/\.tsx?'/, "'");
const using = (from: string, to: string, code = '') => problemsOf({ [from]: importOf(to), [to]: code });

const ACTION = "'use server';";
const AIRPORTS = 'src/server/modules/airports';
const DB_FILE = 'src/server/db/index.ts';
const PAGE = 'src/app/page.tsx';

test.each([
  ['src/front/features/chat/a.tsx', 'src/front/features/hero/public.ts', 'a feature may use only itself'],
  ['src/front/features/chat/a.tsx', `${AIRPORTS}/public.ts`, 'a feature may use only itself'],
  ['src/front/features/chat/a.tsx', 'src/server/infra/ai/key-actions.ts', "start with 'use server'"],
  ['src/front/features/chat/a.tsx', 'test/a.ts', 'only tests'],
  ['src/front/components/ui/a.tsx', 'src/front/features/chat/public.ts', 'shared front code'],
  [PAGE, 'src/front/features/chat/components/chat.tsx', 'only through public.ts'],
  ['src/app/api/route.ts', 'src/server/modules/conversations/service.ts', 'only action.ts and public.ts'],
  ['src/app/api/route.ts', DB_FILE, 'only a repository'],
  ['src/server/agent/a.ts', `${AIRPORTS}/service.ts`, 'only action.ts and public.ts'],
  ['src/server/agent/a.ts', `${AIRPORTS}/utils.ts`, 'the agent may use a module only'],
  ['src/server/agent/a.ts', DB_FILE, 'only a repository'],
  ['src/server/agent/tools/a.ts', `${AIRPORTS}/public.ts`, 'only through action.ts'],
  [`${AIRPORTS}/public.ts`, `${AIRPORTS}/constants.ts`, 'only service functions'],
  [`${AIRPORTS}/public.ts`, `${AIRPORTS}/utils.ts`, 'only service functions'],
  [`${AIRPORTS}/service.ts`, DB_FILE, 'only a repository'],
  [`${AIRPORTS}/service.ts`, 'src/server/modules/conversations/utils.ts', 'another module only through public.ts'],
  [`${AIRPORTS}/utils.ts`, `${AIRPORTS}/repository.ts`, 'only a service'],
  [`${AIRPORTS}/repository.ts`, `${AIRPORTS}/service.ts`, 'only action.ts and public.ts'],
  [`${AIRPORTS}/service.ts`, 'src/server/agent/airport-agent.ts', 'another module only through public.ts'],
  ['src/server/infra/a.ts', `${AIRPORTS}/public.ts`, 'infra may not know'],
  ['src/common/a.ts', 'src/server/infra/a.ts', 'common may only use common'],
])('%s may not use %s', (from, to, reason) => expect(using(from, to)).toEqual([expect.stringContaining(reason)]));

test.each([
  ['src/front/features/chat/a.tsx', 'src/server/modules/conversations/action.ts', ACTION],
  [PAGE, 'src/front/features/chat/public.ts', ''],
  ['src/server/agent/a.ts', `${AIRPORTS}/public.ts`, ''],
  ['src/server/agent/a.ts', `${AIRPORTS}/action.ts`, ACTION],
  [`${AIRPORTS}/public.ts`, `${AIRPORTS}/service.ts`, ''],
  ['src/server/agent/tools/a.ts', `${AIRPORTS}/action.ts`, ACTION],
  [`${AIRPORTS}/service.ts`, `${AIRPORTS}/repository.ts`, ''],
  [`${AIRPORTS}/repository.ts`, DB_FILE, ''],
  ['test/server/agent/a.test.ts', DB_FILE, ''],
])('%s may use %s', (from, to, code) => expect(using(from, to, code)).toEqual([]));

test.each([
  'import { db } from "@/server/db";',
  'import "@/server/db";',
  "import {\n  db, // it's; tricky\n} from '../server/db';",
  "const a = 1; import { b } from './b'; import { db } from '@/server/db';",
  'export { db } from "@/server/db";',
  "export * from '@/server/db';",
  'const x = await import("@/server/db");',
  "const x = import(\n  '@/server/db',\n);",
  "const x = require('@/server/db');",
  "import x = require('@/server/db');",
  "import { db } from '@/common/../server/db';",
  "import { db } from '@/server/db/index.js';",
])('no way of writing an import gets past the check: %s', (code) => {
  expect(problemsOf({ [PAGE]: code, 'src/app/b.ts': '', [DB_FILE]: '' })).toEqual([expect.stringContaining('only a repository')]);
});

test('comments and texts are not imports', () => {
  expect(problemsOf({ [PAGE]: "// import { db } from '@/server/db';\nconst x = \"import('@/server/db')\";", [DB_FILE]: '' })).toEqual([]);
});

test('imports that cannot be checked are problems', () => {
  expect(problemsOf({ [PAGE]: "import '@/nowhere';" })).toEqual([expect.stringContaining('not found')]);
  expect(problemsOf({ [PAGE]: 'import(`./${name}`);' })).toEqual([expect.stringContaining('only known when it runs')]);
});

test('files outside the known folders and plain JavaScript are problems', () => {
  expect(problemsOf({ 'src/server/jobs/a.ts': '' })).toEqual([expect.stringContaining('not in a known folder')]);
  expect(problemsOf({ 'src/common/a.js': '' })).toEqual([expect.stringContaining('use a .ts or .tsx file')]);
  expect(problemsOf({ 'src/common/a.ts': "import '../../scripts/b';", 'scripts/b.ts': '' })).toEqual([expect.stringContaining('outside src')]);
});

test('a module holds only the fixed files', () => {
  for (const file of ['traffic-repository.ts', 'scoring.ts', 'lib/utils.ts']) expect(problemsOf({ [`${AIRPORTS}/${file}`]: '' })).toEqual([expect.stringContaining('a module holds only')]);
  expect(problemsOf({ 'src/server/modules/names.ts': '' })).toContainEqual(expect.stringContaining('a module holds only'));
  for (const file of ['utils.ts', 'tables.ts', 'constants.ts']) expect(problemsOf({ [`${AIRPORTS}/${file}`]: '' })).toEqual([]);
});

test('tests outside the test folder are problems', () => {
  expect(problemsOf({ 'src/common/a.test.ts': '' })).toEqual([expect.stringContaining('tests belong in the test folder')]);
  expect(problemsOf({ 'scripts/lib/a.test.ts': '' })).toEqual([expect.stringContaining('tests belong in the test folder')]);
  expect(problemsOf({ 'test/common/a.test.ts': '' })).toEqual([]);
});

test('a browser file in app may not use server code', () => {
  expect(problemsOf({ [PAGE]: "'use client';\nimport '@/server/infra/key';", 'src/server/infra/key.ts': '' })).toEqual([expect.stringContaining('only server actions')]);
});

test('circular imports are found, but types may point back', () => {
  expect(problemsOf({ 'src/common/a.ts': "import { b } from './b';", 'src/common/b.ts': "import { a } from './a';" })).toEqual(['circular import: src/common/a.ts -> src/common/b.ts -> src/common/a.ts']);
  expect(problemsOf({ 'src/common/a.ts': "import { b } from './b';", 'src/common/b.ts': "import { type A } from './a';" })).toEqual([]);
});

test('screen code may not hide missing backend data', () => {
  for (const code of ['const x = result.data?.name;', 'const x = data ?? [];']) expect(problemsOf({ [PAGE]: code })).toEqual([expect.stringContaining('trust backend data')]);
  expect(problemsOf({ [PAGE]: 'const x = result.ok ? result.data : undefined;' })).toEqual([]);
  expect(problemsOf({ [PAGE]: 'const x = message.metadata?.actions;' })).toEqual([]);
});

test.each([`${AIRPORTS}/action.ts`, 'src/server/infra/ai/key-actions.ts', 'src/app/api/chat/route.ts'])('every runAction takes its input from schemas.ts: %s', (file) => {
  const good = "'use server';\nexport const rank = runAction('rank', rankInput, service.rank);";
  expect(problemsOf({ [file]: good })).toEqual([]);
  expect(problemsOf({ [file]: `${good}\nimport { z } from 'zod';` })).toEqual(expect.arrayContaining([expect.stringContaining('in schemas.ts')]));
});

const SCHEMA_FILES = ['src/common/schemas/a-schema.ts', `${AIRPORTS}/schemas.ts`, 'src/server/infra/ai/schemas.ts'];

test.each(SCHEMA_FILES)('a schema file exports no type: %s', (file) => {
  for (const code of ['export type A = string;', 'export interface A { a: string }', 'type A = string;\nexport { A };', "export type { A } from './b';", "export { type A } from './b';", "export type * from './b';"]) {
    expect(problemsOf({ [file]: code, [file.replace(/[^/]+$/, 'b.ts')]: '' })).toContainEqual(expect.stringContaining('holds only schemas'));
  }
  expect(problemsOf({ [file]: 'type A = string;\nexport const a: A = "";' })).toEqual([]);
});

test.each(SCHEMA_FILES)('no type is taken from a schema file: %s', (file) => {
  const from = file.replace(/[^/]+$/, 'service.ts');
  const name = `./${file.slice(file.lastIndexOf('/') + 1, -3)}`;
  for (const code of [`import type { A } from '${name}';`, `import { a, type A } from '${name}';`, `export type { A } from '${name}';`]) {
    expect(problemsOf({ [from]: code, [file]: '' })).toContainEqual(expect.stringContaining('never from a schema file'));
  }
  expect(problemsOf({ [from]: `import { a } from '${name}';`, [file]: '' })).not.toContainEqual(expect.stringContaining('never from a schema file'));
});

test.each([
  ['src/common/types/a.ts', 'src/common/schemas/a-schema.ts'],
  [`${AIRPORTS}/types.ts`, `${AIRPORTS}/schemas.ts`],
])('%s may build its types on %s', (from, to) => {
  expect(problemsOf({ [from]: `import type { a } from '@/${to.slice(4, -3)}';\nexport type A = typeof a;`, [to]: 'export const a = 1;' })).toEqual([]);
});
