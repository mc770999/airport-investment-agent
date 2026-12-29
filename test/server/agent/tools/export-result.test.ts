import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { FOLDER } from '../../../message-folder';
import { files } from '../../../storage';
import { fileSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import type { AirportMessage } from '@/common/types/airport-message';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { stateFrom } from '@/server/agent/state';
import { candidatesTable } from '@/server/agent/tools/candidates-table';
import { rankExpansionCandidates } from '@/server/modules/airports/service';

vi.mock('@/server/infra/storage', async () => await import('../../../storage'));
vi.mock('@/server/db', async () => {
  const { NEW_ENGLAND, trafficRows } = await import('../../../airport-traffic');
  const rows = [trafficRows('BOS', [18_000_000, 18_000_000, 18_000_000, 19_800_000], 0.8), trafficRows('HVN', [360_000, 480_000, 600_000, 720_000], 0.725)];
  return { db: await (await import('../../../database')).createTestDatabase(`${NEW_ENGLAND} insert into airport_traffic values ${rows.join(', ')}`) };
});

type Call = [toolName: string, input: object];

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const ranking: Call = ['rankCandidates', { region: 'New England' }];
const exporting = (type: string, newerResults = 0): Call => ['exportResult', { name: 'Ranking', type, result: 'rankCandidates', newerResults }];

/** Makes the calls of one step after the other, and returns what each file tool gave back. */
async function run(steps: Call[][], history: AirportMessage[] = []) {
  let step = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const calls = steps[step++] ?? [];
      return {
        stream: convertArrayToReadableStream([
          ...calls.map(([toolName, input], i) => ({ type: 'tool-call' as const, toolCallId: `${step}-${i}`, toolName, input: JSON.stringify(input) })),
          { type: 'finish' as const, usage, finishReason: { unified: calls.length > 0 ? ('tool-calls' as const) : ('stop' as const), raw: undefined } },
        ]),
      };
    },
  });
  const result = await (await createAirportAgent(model, stateFrom(history), FOLDER)).stream({ prompt: 'Files' });
  return (await result.steps).flatMap(({ toolResults }) => toolResults.filter(({ toolName }) => toolName !== 'rankCandidates').map(({ output }) => output));
}

const savedText = () => [...files.values()].map(String);

beforeEach(() => {
  files.clear();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

const earlier = (data: object) =>
  ({ id: 'old', role: 'assistant', parts: [{ type: 'tool-rankCandidates', toolCallId: 'x', state: 'output-available', input: { region: 'New England' }, output: { ok: true, data } }] }) as AirportMessage;

test('the server fills in the figures of the result, as numbers', async () => {
  const [file] = await run([[ranking], [exporting('csv')]]);
  expect(file).toMatchObject({ ok: true, data: { name: 'ranking.csv', details: expect.stringContaining(messages.tools.files.calculated) } });
  const [header, ...lines] = savedText()[0].split('\r\n');
  const { rows } = candidatesTable(await rankExpansionCandidates({ region: 'New England' }));
  expect(header.endsWith(`,"${messages.tools.files.whyColumn}"`)).toBe(true);
  expect(lines).toContain(`"Boston, MA (BOS)",19800000,"+3.2%","80%","+10%",110,180000,75,"${rows.find(({ name }) => name === 'Boston, MA (BOS)')!.reasons.join(' ').replaceAll('"', '""')}"`);
  expect(savedText()[0]).not.toContain(messages.tools.files.summary);
});

test('a CSV has no Why column without reasons, and a reason cannot be a formula', async () => {
  const table = candidatesTable(await rankExpansionCandidates({ region: 'New England' }));
  await run([[exporting('csv')]], [earlier({ ...table, rows: table.rows.map((row) => ({ ...row, reasons: [] })) })]);
  expect(savedText()[0]).not.toContain(`"${messages.tools.files.whyColumn}"`);
  files.clear();
  await run([[exporting('csv')]], [earlier({ ...table, rows: table.rows.map((row) => ({ ...row, reasons: ['=1+1', 'Second.'] })) })]);
  expect(savedText()[0]).toContain(`,75,"'=1+1 Second."\r\n`);
});

test('all four types can be made, and a report has the reasons and the sources', async () => {
  const made = await run([[ranking], [exporting('xlsx'), exporting('pdf'), exporting('md')]]);
  expect(made.map((output) => (output as { ok: boolean }).ok)).toEqual([true, true, true]);
  const report = savedText().find((content) => content.startsWith('# '));
  expect(report).toContain('| Boston, MA (BOS) | 19,800,000 | +3.2% | 80% | +10% | 110 | 180,000 | 75 |');
  expect(report).toContain('## Why Boston, MA (BOS)');
  expect(report).toContain('## Sources');
});

test('a result of an earlier answer can be chosen, also when there is a newer one', async () => {
  const table = { ...candidatesTable(await rankExpansionCandidates({ region: 'New England' })), title: 'The older result' };
  const old = earlier(table);
  await run([[exporting('md')]], [old]);
  await run([[ranking], [exporting('md', 1)], [exporting('md')]], [old]);
  expect(savedText().map((report) => report.startsWith('# The older result'))).toEqual([true, true, false]);
});

test('an unmet demand result of an earlier answer can be exported', async () => {
  const table = { kind: 'table', title: 'Unmet demand', summary: 'S', rowLabel: 'Measure', columns: [{ label: 'SFO', numeric: true }], rows: [{ name: 'Seats filled', cells: ['80.4%'], reasons: [] }], notes: [] };
  const old = { id: 'old', role: 'assistant', parts: [{ type: 'tool-unmetDemand', toolCallId: 'x', state: 'output-available', input: { airport: 'SFO' }, output: { ok: true, data: table } }] } as AirportMessage;
  const [file] = await run([[['exportResult', { name: 'Demand', type: 'csv', result: 'unmetDemand', newerResults: 0 }]]], [old]);
  expect(file).toMatchObject({ ok: true, data: { name: 'demand.csv' } });
  expect(savedText()[0]).toContain('"Seats filled","80.4%"');
});

test('without that result no file is made', async () => {
  expect(await run([[exporting('csv')]])).toMatchObject([{ ok: false, code: 'RESULT_NOT_FOUND' }]);
  expect(files.size).toBe(0);
});

test('files that the AI writes say so', async () => {
  const made = await run([[['createTableFile', { name: 'Blank', type: 'csv', columns: ['A'], rows: [['']] }], ['createReportFile', { name: 'Note', type: 'md', markdown: '# Note' }]]]);
  expect(made).toMatchObject([1, 2].map(() => ({ data: { details: expect.stringContaining(messages.tools.files.byAi) } })));
  expect(savedText().find((content) => content.startsWith('# Note'))).toContain(messages.tools.files.byAi);
});

test('one answer can have five files, one in each step or all at once', async () => {
  const five = Array.from({ length: fileSettings.answer.maxFiles }, () => exporting('csv'));
  await run([[ranking], ...five.map((call) => [call])]);
  expect(files.size).toBe(5);
  files.clear();
  const refused = (await run([[ranking], [...five, exporting('csv')]])).filter((output) => !(output as { ok: boolean }).ok);
  expect(refused).toMatchObject([{ code: 'FILE_LIMIT_REACHED' }]);
  expect(files.size).toBe(5);
});
