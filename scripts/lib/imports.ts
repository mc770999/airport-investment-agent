import { posix } from 'node:path';
import { parseSync, Visitor, type Program } from 'oxc-parser';

export type Import = { from: string; to: string; typeOnly: boolean; takesType: boolean };
type Wanted = { name?: string; typeOnly: boolean; takesType: boolean };

const CODE = /\.[cm]?[jt]sx?$/;
const ENDINGS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const isOwn = (name: string) => name.startsWith('.') || name.startsWith('@/') || name.startsWith('/');

function exportsType({ body }: Program) {
  const declared = body.flatMap((node) => (node.type === 'TSTypeAliasDeclaration' || node.type === 'TSInterfaceDeclaration' ? [node.id.name] : []));
  return body.some((node) => {
    if (node.type === 'ExportAllDeclaration') return node.exportKind === 'type';
    if (node.type === 'ExportDefaultDeclaration') return node.declaration.type === 'TSInterfaceDeclaration';
    if (node.type !== 'ExportNamedDeclaration') return false;
    return node.exportKind === 'type' || node.specifiers.some(({ exportKind, local }) => exportKind === 'type' || (local.type === 'Identifier' && declared.includes(local.name)));
  });
}

function read(file: string, code: string) {
  const { module, program, errors } = parseSync(file, code);
  if (errors.length > 0) throw new Error(`${file} cannot be read: ${errors[0].message}`);

  const wanted: Wanted[] = module.staticImports.map(({ moduleRequest, entries }) => ({ name: moduleRequest.value, typeOnly: entries.length > 0 && entries.every(({ isType }) => isType), takesType: entries.some(({ isType }) => isType) }));
  for (const { entries } of module.staticExports) for (const { moduleRequest, isType } of entries) if (moduleRequest) wanted.push({ name: moduleRequest.value, typeOnly: isType, takesType: isType });

  const addCall = (source: { type: string; value?: unknown } | undefined) => wanted.push({ name: source?.type === 'Literal' && typeof source.value === 'string' ? source.value : undefined, typeOnly: false, takesType: false });
  new Visitor({
    ImportExpression: ({ source }) => void addCall(source),
    CallExpression: ({ callee, arguments: [first] }) => {
      if (callee.type === 'Identifier' && callee.name === 'require') addCall(first);
    },
    TSImportEqualsDeclaration: ({ moduleReference }) => {
      if (moduleReference.type === 'TSExternalModuleReference') addCall(moduleReference.expression);
    },
  }).visit(program);
  return { wanted, exportsType: exportsType(program) };
}

export function findImports(files: Map<string, string>) {
  const imports: Import[] = [];
  const problems: string[] = [];
  const typeExporters: string[] = [];

  for (const [from, code] of files) {
    if (!CODE.test(from)) continue;
    const file = read(from, code);
    if (file.exportsType) typeExporters.push(from);
    for (const { name, typeOnly, takesType } of file.wanted) {
      if (name === undefined) problems.push(`${from} imports a path that is only known when it runs: write the path as plain text`);
      if (name === undefined || !isOwn(name)) continue;
      const path = name.startsWith('@/') ? posix.join('src', name.slice(2)) : posix.join(posix.dirname(from), name);
      const to = [...ENDINGS.map((ending) => path + ending), path.replace(/\.js(x?)$/, '.ts$1')].find((candidate) => files.has(candidate));
      if (to) imports.push({ from, to, typeOnly, takesType });
      else problems.push(`${from} imports ${name}, which was not found`);
    }
  }
  return { imports, problems, typeExporters };
}
