import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { placeNames, rankCandidates } from '@/server/modules/airports/public';
import { createAirportAgent } from '@/server/agent/airport-agent';

const { airport, years } = vi.hoisted(() => ({
  airport: (id: number, code: string, name: string, city: string, state: string) => `(${id}, '${code}', '${name}', '${city}', 1, '${state}', 'US', true, false)`,
  years: (id: number, start: number, before: number, now: number, seats: number) =>
    `(${id}, '2022-08-01', 1, 90000000, 1, 0), (${id}, '2023-08-01', 1, ${start}, 1, 0), (${id}, '2024-08-01', 1, ${start}, 1, 0), (${id}, '2025-08-01', 1, ${before}, 1, 0), (${id}, '2026-08-01', 1, ${now}, ${seats}, 0)`,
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
      ${airport(5, 'BHB', 'Hancock County-Bar Harbor', 'Bar Harbor, ME', 'ME')}, ${airport(6, 'PSM', 'Pease International', 'Portsmouth, ME', 'ME')}, ${airport(7, 'NEW', 'New Field', 'Newtown, ME', 'ME')};
    insert into airport_months values ${years(1, 16_000_000, 21_000_000, 20_000_000, 25_000_000)}, ${years(2, 250_000, 450_000, 500_000, 625_001)}, ${years(3, 1_300_000, 1_300_000, 1_300_000, 2_000_000)},
      ${years(4, 9_000_000, 9_000_000, 9_000_000, 10_000_000)}, ${years(5, 10_000, 9_000, 9_000, 18_000)}, ${years(6, 80_000, 80_000, 86_000, 100_000)}, (7, '2026-08-01', 1, 5000, 6000, 0);
    insert into airport_gates values (1, 100, 'https://example.org'), (2, 5, 'https://example.org'), (3, 10, 'https://example.org'), (4, 60, 'https://example.org'), (5, 1, 'https://example.org'), (7, 1, 'https://example.org');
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

test('a region is ranked by the average of three places among its own airports', async () => {
  const { candidates, dataUntil, growth, leaders, leadersWithoutGates } = await rankCandidates({ region: 'New England' });
  expect(candidates.map(({ code, score }) => `${code} ${score}`)).toEqual(['BOS 89', 'BGR 67', 'PWM 44', 'BHB 0']);
  expect(candidates[0]).toMatchObject({ passengers: 20_000_000, gates: 100, passengersPerGate: 200_000, seatsFilled: 80, comparedWith: 3 });
  expect(candidates[0].growth).toBeCloseTo(((21 / 16) ** (2 / 6) * (20 / 21) ** (3 / 6) - 1) * 100, 6);
  expect(candidates[0].yearlyChanges.map((change) => change.toFixed(2))).toEqual(['0.00', '31.25', '-4.76']);
  expect(growth).toEqual({ years: 3, yearEnds: ['2023-08-31', '2024-08-31', '2025-08-31', '2026-08-31'] });
  expect(dataUntil).toBe('2026-08-31');
  expect([leaders, leadersWithoutGates].map((airports) => airports.map(({ code }) => code))).toEqual([['BOS'], ['BOS', 'BGR']]);
});

test('airports without gates or without earlier years are named, not scored, and never compared with', async () => {
  const { unscored, moreUnscored } = await rankCandidates({ region: 'New England' });
  expect(unscored).toEqual([{ code: 'PSM', city: 'Portsmouth, ME', reason: 'noGates' }, { code: 'NEW', city: 'Newtown, ME', reason: 'noHistory' }]);
  expect(moreUnscored).toBe(0);
  expect((await rankCandidates({ airports: ['PDX'] })).unscored).toEqual([{ code: 'PDX', city: 'Portland, OR', reason: 'noOthers' }]);
});

test('a minimum size or another order never changes a score', async () => {
  const large = await rankCandidates({ region: 'New England', minPassengers: 1_000_000 });
  expect(large.candidates.map(({ code, score }) => `${code} ${score}`)).toEqual(['BOS 89', 'PWM 44']);
  expect(codesOf(await rankCandidates({ region: 'New England', rankBy: 'growth' }))).toEqual(['BGR', 'BOS', 'PWM', 'BHB']);
  expect((await rankCandidates({ airports: ['BGR'] })).candidates[0].score).toBe(67);
});

test('names are matched, and unclear, unknown and small ones are reported', async () => {
  const named = await rankCandidates({ airports: ['bangor', 'pdx', 'Logan', 'Portland', 'LA', 'Bar Harbor'] });
  expect(codesOf(named)).toEqual(['BOS', 'BGR', 'BHB']);
  expect(named.unclear).toEqual([{ text: 'Portland', options: expect.arrayContaining(['Portland, ME (PWM)', 'Portland, OR (PDX)']) }]);
  expect(named.notFound).toEqual(['LA']);
  expect((await rankCandidates({ airports: ['Bar Harbor'], minPassengers: 100_000 })).tooSmall).toEqual(['Bar Harbor']);
});

test('a refused input goes back to the AI, which corrects it and gets a short result', async () => {
  const model = new MockLanguageModelV4({ doStream: [call('1', { region: 'Boston area' }), call('2', { region: 'New England' }), say('Done.')] });
  const result = await createAirportAgent(model, await placeNames()).stream({ prompt: 'Which airports?' });
  await result.consumeStream();

  const [, afterMistake, afterResult] = model.doStreamCalls.map(({ prompt }) => JSON.stringify(prompt));
  expect(afterMistake).toContain('Invalid input for tool rankCandidates');
  expect(afterResult).toContain('Boston, MA (BOS) has the highest score of the 4 airports scored in New England: 89 out of 100.');
  expect(afterResult).not.toContain('columns');
  expect(await result.text).toBe('Done.');
});

test('the AI cannot keep calling the tool forever', async () => {
  const model = new MockLanguageModelV4({ doStream: async () => call(crypto.randomUUID(), { region: 'Nowhere' }) });
  await (await createAirportAgent(model, await placeNames()).stream({ prompt: 'Loop' })).consumeStream();
  expect(model.doStreamCalls).toHaveLength(5);
});
