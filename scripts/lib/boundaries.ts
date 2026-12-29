import { findImports, type Import } from './imports.ts';

type Layer = { files: RegExp; may: RegExp[]; reason: string };

const COMMON = /^src\/common\//;
const SHARED_FRONT = /^src\/front\/(components|core|lib|photos)\//;
const FEATURE = /^src\/front\/features\/[^/]+\//;
const FEATURE_ENTRY = /^src\/front\/features\/[^/]+\/public\.ts$/;
const APP = /^src\/app\//;
const INFRA = /^src\/server\/infra\//;
const DB = /^src\/server\/db\//;
const MODULE = /^src\/server\/modules\/[^/]+\//;
const MODULE_ENTRY = /^src\/server\/modules\/[^/]+\/public\.ts$/;
const MODULE_ACTION = /^src\/server\/modules\/[^/]+\/action\.ts$/;
const SERVER_ACTION = /^src\/server\/(modules\/[^/]+\/action|infra\/.+-actions)\.ts$/;
const REPOSITORY = /^src\/server\/modules\/[^/]+\/repository\.ts$/;
const SERVICE = /^src\/server\/modules\/[^/]+\/service\.ts$/;
const MODULE_FILE = /^src\/server\/modules\/[^/]+\/(action|service|repository|schemas|types|tables|utils|constants|config|public)\.ts$/;
const AGENT = /^src\/server\/agent\//;
const TOOLS = /^src\/server\/agent\/tools\//;
const SCHEMAS = /^src\/(common\/schemas\/.+|server\/(modules\/[^/]+|infra\/.+)\/schemas)\.ts$/;
const TYPES = /^src\/(common\/types\/.+|server\/modules\/[^/]+\/types)\.ts$/;
const RUN_ACTION = 'src/server/infra/run-action.ts';
const ZOD = /from\s*(['"])zod\1/;
const ACTIONS = /\brunAction\(/;
const TEST = /^test\//;
const TEST_FILE = /\.(test|spec)\.[^/]+$/;
const SOURCE = /^src\//;
const PLAIN_SCRIPT = /^(src|scripts|test)\/.*\.([cm]?js|jsx|cts|mts)$/;
const SCREEN_CODE = /^src\/(front|app)\//;
const HIDES_MISSING_DATA = /\bdata\s*(\?\.|\?\?)/;
const OWN_GROUP = /^(src\/front\/features\/[^/]+\/|src\/server\/modules\/[^/]+\/|src\/server\/agent\/|src\/app\/)/;

const TYPE_EXCEPTIONS = [{ from: 'src/common/types/airport-message.ts', to: 'src/server/agent/airport-agent.ts' }];

const LAYERS: Layer[] = [
  { files: COMMON, may: [COMMON], reason: 'common may only use common' },
  { files: SHARED_FRONT, may: [COMMON, SHARED_FRONT], reason: 'shared front code may not know features, pages or the server' },
  { files: FEATURE, may: [COMMON, SHARED_FRONT, SERVER_ACTION], reason: 'a feature may use only itself, shared code and server actions' },
  { files: APP, may: [COMMON, SHARED_FRONT, FEATURE_ENTRY, SERVER_ACTION, INFRA, /^src\/server\/agent\/answer-question\.ts$/], reason: 'a page or route may use a feature only through public.ts, and a module only through action.ts' },
  { files: DB, may: [COMMON, DB], reason: 'the database code may not know the rest of the server' },
  { files: INFRA, may: [COMMON, INFRA], reason: 'infra may not know modules, the agent or the database' },
  { files: MODULE, may: [COMMON, INFRA, DB, MODULE_ENTRY], reason: 'a module may use another module only through public.ts' },
  { files: TOOLS, may: [COMMON, AGENT, MODULE_ACTION], reason: 'a tool may use a module only through action.ts' },
  { files: AGENT, may: [COMMON, INFRA, MODULE_ENTRY, MODULE_ACTION], reason: 'the agent may use a module only through action.ts or public.ts, and never the database' },
];

const runsInBrowser = (code: string) => /^\s*(['"])use client\1/.test(code);
const isServerAction = (code: string) => /^\s*(['"])use server\1/.test(code);

function reasonAgainst({ from, to, typeOnly, takesType }: Import, files: Map<string, string>) {
  if (typeOnly && TYPE_EXCEPTIONS.some((exception) => exception.from === from && exception.to === to)) return undefined;
  if (takesType && SCHEMAS.test(to) && !TYPES.test(from)) return 'take a type from a types file, never from a schema file';
  if (TEST.test(to)) return TEST.test(from) ? undefined : 'only tests may use test files';
  if (!SOURCE.test(from)) return undefined;
  if (!SOURCE.test(to)) return 'the app may not use files outside src';
  if (DB.test(to) && !DB.test(from) && !REPOSITORY.test(from)) return 'only a repository may use the database';
  if (REPOSITORY.test(to) && !SERVICE.test(from)) return 'only a service may use a repository';
  if (SERVICE.test(to) && !MODULE_ENTRY.test(from) && !MODULE_ACTION.test(from)) return 'only action.ts and public.ts may use a service';
  if (SERVER_ACTION.test(to) && (FEATURE.test(from) || runsInBrowser(files.get(from) ?? '')) && !isServerAction(files.get(to) ?? '')) return "the browser may only use server files that start with 'use server'";
  if (APP.test(from) && runsInBrowser(files.get(from) ?? '') && to.startsWith('src/server/') && !SERVER_ACTION.test(to)) return 'a browser file may use only server actions';

  if (MODULE_ENTRY.test(from) && !SERVICE.test(to)) return 'public.ts may share only service functions, so put other shared code in common';

  const group = OWN_GROUP.exec(from)?.[0];
  if (group && to.startsWith(group)) return undefined;
  const layer = LAYERS.find(({ files: own }) => own.test(from));
  return layer && !layer.may.some((allowed) => allowed.test(to)) ? layer.reason : undefined;
}

function findCircles(imports: Import[]) {
  const next = Map.groupBy(imports.filter(({ typeOnly }) => !typeOnly), ({ from }) => from);
  const done = new Set<string>();
  const circles: string[] = [];

  const visit = (file: string, path: string[]) => {
    if (path.includes(file)) return void circles.push([...path.slice(path.indexOf(file)), file].join(' -> '));
    if (done.has(file)) return;
    for (const { to } of next.get(file) ?? []) visit(to, [...path, file]);
    done.add(file);
  };
  for (const file of next.keys()) visit(file, []);
  return circles;
}

export function findProblems(files: Map<string, string>) {
  const { imports, problems, typeExporters } = findImports(files);
  const names = [...files.keys()];
  return [
    ...problems,
    ...typeExporters.filter((file) => SCHEMAS.test(file)).map((file) => `${file}: a schema file holds only schemas, so write its types in a types file`),
    ...names.filter((file) => TEST_FILE.test(file) && !TEST.test(file)).map((file) => `${file}: tests belong in the test folder`),
    ...names.filter((file) => file.startsWith('src/server/modules/') && !MODULE_FILE.test(file)).map((file) => `${file}: a module holds only action, service, repository, schemas, types, tables, utils, constants, config and public`),
    ...names.filter((file) => SOURCE.test(file) && file !== RUN_ACTION).filter((file) => ACTIONS.test(files.get(file) ?? '') && ZOD.test(files.get(file) ?? '')).map((file) => `${file}: write what an action takes and returns in schemas.ts`),
    ...names.filter((file) => PLAIN_SCRIPT.test(file)).map((file) => `${file}: use a .ts or .tsx file, so every check can read it`),
    ...names.filter((file) => SCREEN_CODE.test(file) && HIDES_MISSING_DATA.test(files.get(file) ?? '')).map((file) => `${file}: trust backend data, so write data.name and not data?.name or data ?? other`),
    ...names.filter((file) => SOURCE.test(file) && !LAYERS.some(({ files: own }) => own.test(file))).map((file) => `${file} is not in a known folder, so no rule covers it`),
    ...imports.flatMap((found) => {
      const reason = reasonAgainst(found, files);
      return reason ? [`${found.from} imports ${found.to}: ${reason}`] : [];
    }),
    ...findCircles(imports).map((circle) => `circular import: ${circle}`),
  ];
}
