import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { placeNames, rankCandidates } from '@/server/modules/airports/public';
import { createAirportAgent } from '@/server/agent/airport-agent';

const { airport, year, forecast } = vi.hoisted(() => ({
  airport: (id: number, code: string, name: string, city: string, state: string) => `(${id}, '${code}', '${name}', '${city}', 1, '${state}', 'US', true, false)`,
  year: (id: number, passengers: number, seatsFilled: number, change: number) =>
  `(${id}, '2026-08-01', 1, ${passengers}, ${Math.round((passengers / seatsFilled) * 100)}, 0), (${id}, '2025-08-01', 1, ${Math.round(passengers / (1 + change / 100))}, ${passengers * 2}, 0)`,
  forecast: (id: number, base: number, growth: number) => `(${id}, 2025, ${base}, false), (${id}, 2035, ${Math.round(base * (1 + growth / 100) ** 10)}, true)`,
}));

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States');
    insert into regions values ('New England'), ('Pacific');
    insert into states values ('MA', 'Massachusetts', 'New England'), ('ME', 'Maine', 'New England'), ('OR', 'Oregon', 'Pacific');
    insert into city_areas values (1, 'Area');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values
      ${airport(1, 'BOS', 'Logan International', 'Boston, MA', 'MA')}, ${airport(2, 'BGR', 'Bangor International', 'Bangor, ME', 'ME')},
      ${airport(3, 'PWM', 'Portland International Jetport', 'Portland, ME', 'ME')}, ${airport(4, 'PDX', 'Portland International', 'Portland, OR', 'OR')},
      ${airport(5, 'BHB', 'Hancock County-Bar Harbor', 'Bar Harbor, ME', 'ME')};
    insert into airport_months values ${year(1, 20_000_000, 81, -2)}, ${year(2, 500_000, 80, 14)}, ${year(3, 1_300_000, 75, 0)}, ${year(4, 9_000_000, 78, 1)}, ${year(5, 9_000, 50, 1)};
    insert into forecasts values ${forecast(1, 20_000_000, 2.4)}, ${forecast(2, 500_000, 2.6)}, ${forecast(3, 1_300_000, 1.5)}, ${forecast(4, 9_000_000, 2.0)}, ${forecast(5, 9_000, 1)};
    insert into data_sources values ('airport_traffic', 'T-100', 'https://example.org', '2026-08-31');`),
}));

type StreamPart = Awaited<ReturnType<MockLanguageModelV4['doStream']>>['stream'] extends ReadableStream<infer Part> ? Part : never;

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const reply = (part: StreamPart[], reason: 'stop' | 'tool-calls') => ({
  stream: convertArrayToReadableStream<StreamPart>([{ type: 'stream-start', warnings: [] }, ...part, { type: 'finish', usage, finishReason: { unified: reason, raw: undefined } }]),
});
const call = (id: string, input: object) => reply([{ type: 'tool-call', toolCallId: id, toolName: 'rankCandidates', input: JSON.stringify(input) }], 'tool-calls');
const say = (delta: string) => reply([{ type: 'text-start', id: 't' }, { type: 'text-delta', id: 't', delta }, { type: 'text-end', id: 't' }], 'stop');

const codesOf = ({ candidates }: Awaited<ReturnType<typeof rankCandidates>>) => candidates.map(({ code }) => code);

test('a region is ranked by verdict, then by added passengers', async () => {
  const { candidates, dataUntil } = await rankCandidates({ region: 'New England' });
  expect(candidates.map(({ code, verdict }) => `${code} ${verdict}`)).toEqual(['BOS possible', 'BGR possible', 'PWM weak']);
  expect(candidates[1]).toMatchObject({ passengers: 500_000, sizeGroup: 'large' });
  expect(candidates[1].growth).toBeCloseTo(2.6, 3);
  expect(candidates[1].recentChange).toBeCloseTo(14, 3);
  expect(candidates[1].normal.growth).toBeCloseTo(2.2, 3);
  expect(dataUntil).toBe('2026-08-31');
});

test('order and minimum size follow the input', async () => {
  expect(codesOf(await rankCandidates({ region: 'New England', rankBy: 'growth' }))).toEqual(['BGR', 'BOS', 'PWM']);
  expect(codesOf(await rankCandidates({ region: 'New England', minPassengers: 1_000_000 }))).toEqual(['BOS', 'PWM']);
});

test('names are matched, and unclear, unknown and small ones are reported', async () => {
  const named = await rankCandidates({ airports: ['bangor', 'pdx', 'Logan', 'Portland', 'LA', 'Bar Harbor'] });
  expect(codesOf(named).sort()).toEqual(['BGR', 'BOS', 'PDX']);
  expect(named.unclear).toEqual([{ text: 'Portland', options: expect.arrayContaining(['Portland, ME (PWM)', 'Portland, OR (PDX)']) }]);
  expect(named.notFound).toEqual(['LA']);
  expect(named.tooSmall).toEqual(['Bar Harbor']);
});

test('a refused input goes back to the AI, which corrects it and gets a short result', async () => {
  const model = new MockLanguageModelV4({ doStream: [call('1', { region: 'Boston area' }), call('2', { region: 'New England' }), say('Done.')] });
  const result = await createAirportAgent(model, await placeNames()).stream({ prompt: 'Which airports?' });
  await result.consumeStream();

  const [, afterMistake, afterResult] = model.doStreamCalls.map(({ prompt }) => JSON.stringify(prompt));
  expect(afterMistake).toContain('Invalid input for tool rankCandidates');
  expect(afterResult).toContain('No airport is a strong candidate yet');
  expect(afterResult).not.toContain('columns');
  expect(await result.text).toBe('Done.');
});

test('the AI cannot keep calling the tool forever', async () => {
  const model = new MockLanguageModelV4({ doStream: async () => call(crypto.randomUUID(), { region: 'Nowhere' }) });
  await (await createAirportAgent(model, await placeNames()).stream({ prompt: 'Loop' })).consumeStream();
  expect(model.doStreamCalls).toHaveLength(5);
});
