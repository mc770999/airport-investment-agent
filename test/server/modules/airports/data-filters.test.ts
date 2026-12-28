import { expect, test, vi } from 'vitest';

const { airport, month, hours, quiet, route } = vi.hoisted(() => ({
  airport: (id: number, code: string, city: string, state: string | null = 'CA', country = 'US') => `(${id}, '${code}', '${code} Airport', '${city}', 1, ${state ? `'${state}'` : 'null'}, '${country}', true, false)`,
  month: (id: number, day: string, passengers: number, seats: number, departures = 20_000) => `(${id}, '${day}', ${departures}, ${passengers}, ${seats}, 0)`,
  hours: (id: number, day: string, departures: number, late: number, arrivals: number, airTraffic: number) => `(${id}, '${day}', 8, ${departures}, ${late}, ${departures * 20}, 0, ${arrivals}, ${airTraffic})`,
  quiet: (id: number, day: string) => `(${id}, '${day}', 10)`,
  route: (to: number, day: string, cargo: boolean, flights: number) => `(1, ${to}, '${day}', ${cargo}, 500, ${flights}, 900, 1000)`,
}));

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States'), ('CA', 'Canada');
    insert into regions values ('Pacific');
    insert into states values ('CA', 'California', 'Pacific');
    insert into city_areas values (1, 'Area');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values
      ${airport(1, 'AAA', 'Alpha, CA')}, ${airport(2, 'BBB', 'Beta, CA')}, ${airport(3, 'CCC', 'Gamma, CA')}, ${airport(4, 'DDD', 'Delta, CA')},
      ${airport(5, 'YYZ', 'Toronto, Canada', null, 'CA')}, ${airport(6, 'NOF', 'Nofore, CA')}, ${airport(7, 'NEW', 'Newtown, CA')}, ${airport(8, 'CGO', 'Cargoville, CA')};
    insert into airport_months values
      ${month(1, '2026-08-01', 1_100_000, 1_375_000, 500)}, ${month(1, '2025-08-01', 1_000_000, 2_000_000)}, ${month(1, '2024-08-01', 5_000_000, 6_000_000)}, ${month(1, '2026-09-01', 7_000_000, 7_000_000)},
      ${month(2, '2026-08-01', 500_000, 625_000, 4000)}, ${month(3, '2026-08-01', 500_000, 625_000)}, ${month(4, '2026-08-01', 500_000, 625_000)},
      ${month(5, '2026-08-01', 9_000_000, 9_000_000)}, ${month(5, '2025-08-01', 9_000_000, 9_000_000)},
      ${month(6, '2026-08-01', 400_000, 500_000)}, ${month(6, '2025-08-01', 400_000, 500_000)}, ${month(7, '2026-08-01', 300_000, 400_000)}, ${month(8, '2026-08-01', 0, 0)};
    insert into airport_months values ${month(1, '2023-08-01', 900_000, 1)}, ${month(6, '2023-08-01', 400_000, 1)}, ${month(6, '2024-08-01', 400_000, 1)};
    insert into airport_gates values (1, 10, 'https://example.org'), (2, 5, 'https://example.org'), (5, 9, 'https://example.org'), (6, 4, 'https://example.org');
    insert into forecasts values (1, 2025, 1000000, false), (1, 2035, 1200000, true), (7, 2025, 300000, false), (7, 2035, 360000, true);
    insert into airport_hours values
      ${hours(1, '2026-08-01', 1000, 200, 2000, 5000)}, ${hours(1, '2025-08-01', 1000, 1000, 1000, 900_000)}, ${hours(1, '2026-09-01', 1000, 1000, 1000, 900_000)},
      ${hours(2, '2026-08-01', 1000, 100, 1000, 1000)}, ${hours(3, '2026-08-01', 999, 999, 999, 999)}, ${hours(4, '2026-08-01', 1000, 100, 0, 0)}, ${hours(5, '2026-08-01', 1000, 100, 1000, 1000)};
    insert into quiet_taxi values ${quiet(1, '2026-08-01')}, ${quiet(1, '2025-08-01')}, ${quiet(1, '2026-09-01')}, ${quiet(2, '2026-08-01')}, ${quiet(3, '2026-08-01')}, ${quiet(4, '2026-08-01')}, ${quiet(5, '2026-08-01')};
    insert into route_months values
      ${route(2, '2026-08-01', false, 40)}, ${route(3, '2026-08-01', true, 40)}, ${route(4, '2025-08-01', false, 40)}, ${route(6, '2026-09-01', false, 40)},
      (8, 1, '2026-08-01', true, 500, 40, 0, 0), (6, 1, '2026-08-01', false, 500, 19, 90, 100);
    insert into data_sources values ('airport_traffic', 'T-100', 'https://example.org', '2026-08-31'), ('route_traffic', 'T-100', 'https://example.org', '2026-08-31'), ('on_time', 'On-Time', 'https://example.org', '2026-08-31');`),
}));

const { compareCongestion, estimateUnmetDemand, rankCandidates } = await import('@/server/modules/airports/service');

test('traffic counts the last year against the year before, for US airports only', async () => {
  const { candidates, notFound } = await rankCandidates({ airports: ['AAA', 'YYZ'] });
  expect(candidates).toHaveLength(1);
  expect(candidates[0]).toMatchObject({ passengers: 1_100_000, seatsFilled: 80 });
  expect(candidates[0].yearlyChanges[2]).toBeCloseTo(10, 9);
  expect(notFound).toEqual(['YYZ']);
});

test('airports without a score are reported with the reason, largest first, and cargo airports are left out', async () => {
  const { unscored, candidates } = await rankCandidates({ region: 'Pacific' });
  expect(candidates.map(({ code }) => code)).toEqual(['AAA', 'NOF']);
  expect(unscored.map(({ code, reason }) => `${code} ${reason}`).sort()).toEqual(['BBB noHistory', 'CCC noGates', 'DDD noGates', 'NEW noGates']);
  expect(unscored.at(-1)?.code).toBe('NEW');
  expect((await rankCandidates({ airports: ['CGO'] })).notFound).toEqual(['CGO']);
});

test('delays use the last year, per departure or arrival, for airports with enough flights', async () => {
  const { airports, comparedWith, noDelayData } = await compareCongestion({ airports: ['AAA', 'BBB', 'CCC', 'DDD'] });
  expect(comparedWith).toBe(2);
  expect(airports.map(({ code }) => code)).toEqual(['AAA', 'BBB']);
  expect(airports[0]).toMatchObject({ airTrafficDelay: 2.5, lateShare: 20, extraTaxi: 10, coverage: 100 });
  expect(airports[1]).toMatchObject({ coverage: 25 });
  expect(noDelayData).toEqual(['CCC', 'DDD']);
});

test('unmet demand uses only passenger routes of the last year', async () => {
  const { estimate } = await estimateUnmetDemand({ airport: 'AAA' });
  expect(estimate?.routes.map(({ code }) => code)).toEqual(['BBB']);
});

test('without usable routes or seats there is no estimate', async () => {
  expect((await estimateUnmetDemand({ airport: 'NOF' })).cannotEstimate).toEqual({ code: 'NOF', city: 'Nofore, CA', reason: 'noRoutes' });
  expect((await estimateUnmetDemand({ airport: 'CGO' })).cannotEstimate).toEqual({ code: 'CGO', city: 'Cargoville, CA', reason: 'noSeats' });
});
