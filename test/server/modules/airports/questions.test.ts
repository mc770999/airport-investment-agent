import { expect, test, vi } from 'vitest';
import { turnedAwayPerSeat } from '@/server/modules/airports/utils';

const { airport, traffic, hours, route } = vi.hoisted(() => ({
  airport: (id: number, code: string, city: string, area: number) => `(${id}, '${code}', '${code} Airport', '${city}', ${area}, 'CA', 'US', true, false)`,
  traffic: (id: number, passengers: number, seats: number) => `(${id}, '2026-08-01', 20000, ${passengers}, ${seats}, 0), (${id}, '2025-08-01', 20000, ${passengers}, ${seats}, 0)`,
  hours: (id: number, late: number, taxi: number, airTraffic: number) => `(${id}, '2026-08-01', 8, 10000, ${late}, ${taxi}, 0, 10000, ${airTraffic}), (${id}, '2025-08-01', 8, 10000, 10000, 900000, 0, 10000, 900000)`,
  route: (from: number, to: number, cargo: boolean, miles: number, flights: number, passengers = 0, seats = 0, month = '2026-08-01') => `(${from}, ${to}, '${month}', ${cargo}, ${miles}, ${flights}, ${passengers}, ${seats})`,
}));

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States');
    insert into regions values ('Pacific');
    insert into states values ('CA', 'California', 'Pacific');
    insert into city_areas values (1, 'North'), (2, 'South');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values
      ${airport(1, 'SFO', 'San Francisco, CA', 1)}, ${airport(2, 'OAK', 'Oakland, CA', 1)}, ${airport(3, 'LAX', 'Los Angeles, CA', 2)}, ${airport(4, 'SNA', 'Santa Ana, CA', 2)}, ${airport(5, 'TIN', 'Tinytown, CA', 2)};
    insert into airport_months values ${traffic(1, 900_000, 1_000_000)}, ${traffic(2, 350_000, 500_000)}, ${traffic(3, 1_600_000, 2_000_000)}, ${traffic(4, 400_000, 500_000)}, ${traffic(5, 900, 2000)};
    insert into airport_hours values ${hours(1, 3000, 250_000, 90_000)}, ${hours(2, 1000, 130_000, 10_000)}, ${hours(3, 2000, 200_000, 30_000)}, ${hours(4, 1500, 150_000, 20_000)};
    insert into quiet_taxi values (1, '2026-08-01', 12), (2, '2026-08-01', 8), (3, '2026-08-01', 11), (4, '2026-08-01', 9), (1, '2025-08-01', 1);
    insert into forecasts values (1, 2025, 900000, false), (1, 2035, 1080000, true);
    insert into route_months values
      ${route(1, 3, false, 337, 60, 9000, 10_000)}, ${route(1, 4, false, 3000, 30, 4000, 5000)}, ${route(1, 2, false, 2600, 5, 990, 1000)}, ${route(1, 3, true, 3600, 105)}, ${route(2, 3, false, 337, 100, 7000, 10_000)}, ${route(1, 3, false, 5000, 999, 9, 10, '2025-08-01')};
    insert into data_sources values ('airport_traffic', 'T-100', 'https://example.org', '2026-08-31'), ('route_traffic', 'T-100', 'https://example.org', '2026-09-30'), ('on_time', 'On-Time', 'https://example.org', '2026-10-31');`),
}));

const { compareCongestion, estimateUnmetDemand, longHaulShare } = await import('@/server/modules/airports/service');

test('long haul is counted apart for passenger and cargo flights of the last year', async () => {
  const { airports, dataUntil } = await longHaulShare({ airports: ['SFO'] });
  expect(airports[0]).toMatchObject({
    passenger: { flights: 95, longHaul: 30, ifShorter: 35, ifLonger: 0 }, cargo: { flights: 105, longHaul: 105, ifLonger: 105 }, all: { flights: 200, longHaul: 135 },
  });
  expect(airports[0].routes.map(({ code, flights }) => `${code} ${flights}`)).toEqual(['LAX 105', 'SNA 30']);
  expect(dataUntil).toBe('2026-08-31');
});

test('the long haul distance follows the input, and unknown names are reported', async () => {
  const { airports, notFound } = await longHaulShare({ airports: ['San Francisco', 'Atlantis'], miles: 2500 });
  expect(airports[0].passenger.longHaul).toBe(35);
  expect(notFound).toEqual(['Atlantis']);
});

test('congestion uses the extra taxi time and the place among other airports', async () => {
  const { airports, comparedWith, noDelayData } = await compareCongestion({ airports: ['Santa Ana', 'Los Angeles', 'SFO', 'TIN'] });
  expect(airports.map(({ code, score, level }) => `${code} ${score} ${level}`)).toEqual(['SFO 100 high', 'LAX 67 medium', 'SNA 33 medium']);
  expect(airports[1]).toMatchObject({ extraTaxi: 9, lateShare: 20, airTrafficDelay: 3, coverage: 50 });
  expect(comparedWith).toBe(4);
  expect(noDelayData).toEqual(['TIN']);
});

test('fuller planes turn more people away', () => {
  expect(turnedAwayPerSeat(0.6, 0.2)).toBeLessThan(0.001);
  expect(turnedAwayPerSeat(0.9, 0.2)).toBeGreaterThan(turnedAwayPerSeat(0.8, 0.2));
  expect(turnedAwayPerSeat(0.9, 0.35)).toBeGreaterThan(turnedAwayPerSeat(0.9, 0.2));
  expect(turnedAwayPerSeat(1, 0.35)).toBe(turnedAwayPerSeat(0.95, 0.35));
});

test('unmet demand is a range by route, with its reasons', async () => {
  const { estimate } = await estimateUnmetDemand({ airport: 'SFO' });
  expect(estimate?.routes.map(({ code }) => code)).toEqual(['LAX', 'SNA']);
  expect(estimate?.turnedAway.low).toBeGreaterThan(0);
  expect(estimate?.turnedAway.high).toBeGreaterThan(estimate?.turnedAway.low ?? 0);
  expect(estimate?.nearby).toMatchObject([{ code: 'OAK', city: 'Oakland, CA', filled: 70, passengers: 7000, departures: 100 }]);
  expect(estimate?.nearby[0].turnedAway.high).toBeCloseTo(turnedAwayPerSeat(0.7, 0.35) * 10_000, 5);
  expect(estimate?.congestion?.limit).toEqual({ from: '2026-03-30', until: '2026-09-29' });
  expect(estimate?.congestion?.level).toBe('high');
  expect(estimate?.future?.moreSeats).toBeCloseTo(200_000, 0);
});

test('an unknown airport gives no estimate', async () => {
  expect(await estimateUnmetDemand({ airport: 'Atlantis' })).toEqual({ unclear: [], notFound: ['Atlantis'] });
});
