import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import messages from './en.json';

const code = globSync('src/**/*.{ts,tsx}').filter((path) => !path.includes('.test.')).map((path) => readFileSync(path, 'utf8')).join('\n');
const words = new Set(code.match(/\w+/g));

const namesIn = (value: unknown): string[] => (typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.entries(value).flatMap(([name, inner]) => [name, ...namesIn(inner)]) : []);

test('every text has a name that the code uses', () => {
  expect(namesIn(messages).filter((name) => !words.has(name))).toEqual([]);
});
