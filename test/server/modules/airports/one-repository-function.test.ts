import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const service = readFileSync(`${import.meta.dirname}/../../../../src/server/modules/airports/service.ts`, 'utf8');
const imported = service.match(/import \{ (.+) \} from '\.\/repository';/)![1].split(', ');
// Every top-level function, the private helpers too.
const functions = service.split(/^(?=(?:export )?(?:async )?(?:function|const) )/m).slice(1).map((source) => ({ name: source.match(/(?:function|const) (\w+)/)![1], source }));

test.each(functions)('$name reads with at most one repository function', ({ source }) => {
  const uses = source.match(new RegExp(`\\b(${imported.join('|')})\\b`, 'g')) ?? [];
  expect(uses.length).toBeLessThanOrEqual(1);
});
