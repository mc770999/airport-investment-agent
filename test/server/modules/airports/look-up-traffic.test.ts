import { afterEach, beforeEach, expect, test, vi } from 'vitest';

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States');
    insert into regions values ('New England');
    insert into states values ('MA', 'Massachusetts', 'New England');
    insert into city_areas values (1, 'Area');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values (10721, 'BOS', 'Logan International', 'Boston, MA', 1, 'MA', 'US', true, false);
    insert into airport_months values (10721, '2025-12-01', 10, 700, 1000, 70), (10721, '2026-08-01', 10, 800, 1000, 80);
    insert into data_sources values ('airport_traffic', 'T-100', 'https://example.org', '2026-08-31');`),
}));

const { lookUpTraffic, lookUpTrafficInput } = await import('@/server/modules/airports/public');

const api = vi.fn<typeof fetch>();
const row = (month: string, passengers?: string) => ({ origin_airport_id: '10721', reporting_month: `${month}T00:00:00.000`, total_departures: '5', total_passengers: passengers, total_seats: '600', outbound_international_1: '40' });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28'), toFake: ['Date'] });
  vi.stubGlobal('fetch', api);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  api.mockReset();
});

test('months newer than the saved data are read live and added once', async () => {
  api.mockResolvedValue(Response.json([row('2026-08-01', '9999'), row('2026-09-01', '500'), row('2026-10-01')]));
  const { airports, live } = await lookUpTraffic({ airports: ['Boston'] });
  expect(live).toBe('added');
  expect(airports[0].years.map(({ year, passengers, lastMonth }) => [year, passengers, lastMonth])).toEqual([[2025, 700, '2025-12-01'], [2026, 1300, '2026-10-01']]);
  const asked = new URL(String(api.mock.calls[0][0]));
  expect(asked.searchParams.get('$where')).toBe("origin_airport_id in ('10721') and reporting_month > '2026-08-31T00:00:00'");
});

test('no newer months and no answer are told apart, and the saved data still answers', async () => {
  const lookUp = async () => {
    const { airports, live } = await lookUpTraffic({ airports: ['BOS'], fromYear: 2026 });
    return [live, airports[0].years[0].passengers];
  };
  api.mockResolvedValue(Response.json([]));
  expect(await lookUp()).toEqual(['nothingNew', 800]);
  api.mockResolvedValueOnce(new Response('busy', { status: 503 })).mockResolvedValueOnce(Response.json([]));
  expect(await lookUp()).toEqual(['nothingNew', 800]);
  api.mockResolvedValue(new Response('busy', { status: 503 }));
  expect(await lookUp()).toEqual(['noAnswer', 800]);
  api.mockResolvedValue(Response.json([{ wrong: true }]));
  expect(await lookUp()).toEqual(['noAnswer', 800]);
});

test('years that are complete in the saved data do not call the API', async () => {
  expect((await lookUpTraffic({ airports: ['BOS'], toYear: 2025 })).live).toBe('notNeeded');
  expect(await lookUpTraffic({ airports: ['Atlantis'] })).toMatchObject({ airports: [], notFound: ['Atlantis'], live: 'notNeeded' });
  expect(api).not.toHaveBeenCalled();
});

test('only the last five years can be asked for', () => {
  const accepts = (input: object) => lookUpTrafficInput().safeParse({ airports: ['BOS'], ...input }).success;
  expect([accepts({}), accepts({ fromYear: 2022 }), accepts({ fromYear: 2021 }), accepts({ toYear: 2027 }), accepts({ fromYear: 2025, toYear: 2024 })]).toEqual([true, true, false, false, false]);
});
