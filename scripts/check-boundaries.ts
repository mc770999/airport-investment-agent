import { globSync, readFileSync } from 'node:fs';
import { findProblems } from './lib/boundaries.ts';

const files = new Map(globSync('{src,scripts,test}/**/*.*').map((path) => [path.replaceAll('\\', '/'), /\.[cm]?[jt]sx?$/.test(path) ? readFileSync(path, 'utf8') : '']));
const problems = findProblems(files);

for (const problem of problems) console.error(problem);
console.log(problems.length > 0 ? `${problems.length} boundary problems` : `Boundaries are respected in ${files.size} files`);
process.exitCode = problems.length > 0 || files.size === 0 ? 1 : 0;
