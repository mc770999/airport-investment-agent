import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import { createAirportAgent } from '@/server/agent/airport-agent';

const { airport, hours, route } = vi.hoisted(() => ({
  airport: (id: number, code: string, city: string) => `(${id}, '${code}', '${code} Airport', '${city}', 1, 'CA', 'US', true, false)`,
  hours: (id: number, late: number, taxi: number, airTraffic: number) => `(${id}, '2026-08-01', 8, 10000, ${late}, ${taxi}, 0, 10000, ${airTraffic})`,
  route: (to: number, cargo: boolean, miles: number, flights: number, day = '2026-08-01') => `(1, ${to}, '${day}', ${cargo}, ${miles}, ${flights}, 0, 0)`,
}));

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States');
    insert into regions values ('Pacific');
    insert into states values ('CA', 'California', 'Pacific');
    insert into city_areas values (1, 'Area');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values
      ${airport(1, 'SFO', 'San Francisco, CA')}, ${airport(2, 'LAX', 'Los Angeles, CA')};
    insert into airport_months values (1, '2026-08-01', 20000, 900000, 1000000, 0), (2, '2026-08-01', 20000, 900000, 1000000, 0);
    insert into airport_hours values ${hours(1, 3000, 250_000, 90_000)}, ${hours(2, 1000, 130_000, 10_000)};
    insert into quiet_taxi values (1, '2026-08-01', 12), (2, '2026-08-01', 8);
    insert into route_months values ${route(2, false, 3000, 25)}, ${route(2, false, 500, 75, '2026-07-01')};
    insert into data_sources values ('airport_traffic', 'T-100', 'https://example.org', '2026-08-31'), ('route_traffic', 'T-100', 'https://example.org', '2026-08-31'), ('on_time', 'On-Time', 'https://example.org', '2026-08-31');`),
}));

type StreamPart = Awaited<ReturnType<MockLanguageModelV4['doStream']>>['stream'] extends ReadableStream<infer Part> ? Part : never;

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const reply = (part: StreamPart[], reason: 'stop' | 'tool-calls') => ({
  stream: convertArrayToReadableStream<StreamPart>([{ type: 'stream-start', warnings: [] }, ...part, { type: 'finish', usage, finishReason: { unified: reason, raw: undefined } }]),
});

async function givenToTheAi(toolName: string, input: object) {
  const model = new MockLanguageModelV4({
    doStream: [
      reply([{ type: 'tool-call', toolCallId: '1', toolName, input: JSON.stringify(input) }], 'tool-calls'),
      reply([{ type: 'text-start', id: 't' }, { type: 'text-delta', id: 't', delta: 'Done.' }, { type: 'text-end', id: 't' }], 'stop'),
    ],
  });
  await (await createAirportAgent(model, { regions: ['Pacific'], states: ['CA'] }).stream({ prompt: 'Question' })).consumeStream();
  return JSON.stringify(model.doStreamCalls[1].prompt);
}

test('the AI gets the congestion comparison in words', async () => {
  const result = await givenToTheAi('compareCongestion', { airports: ['LAX', 'SFO'] });
  expect(result).toContain('San Francisco, CA (SFO) is more congested than Los Angeles, CA (LAX): 100 against 0 out of 100.');
});

test('the AI gets the long haul share in words', async () => {
  const result = await givenToTheAi('longHaulShare', { airports: ['SFO'] });
  expect(result).toContain('25.0% of flights leaving San Francisco, CA (SFO) are long haul, meaning 3,000 miles or more. It has no cargo flights.');
});
