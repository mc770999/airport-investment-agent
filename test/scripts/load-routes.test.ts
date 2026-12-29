import { sql } from 'drizzle-orm';
import { beforeEach, expect, test, vi } from 'vitest';
import { flightRoutes } from '@/server/modules/airports/tables';

const YEAR = new Date().getFullYear();
const state = vi.hoisted(() => ({ api: [] as object[], db: undefined as never }));

vi.mock('../../scripts/lib/database', async (importOriginal) => ({ ...(await importOriginal<object>()), connectLoader: () => state.db }));
vi.mock('../../scripts/lib/airport-api', () => ({ fetchAirportMonths: async () => state.api }));
vi.mock('../../scripts/lib/route-file', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  downloadRouteFile: async (year: number) =>
    ['"ORIGIN","DEST","DEST_COUNTRY","YEAR","MONTH","AIRCRAFT_CONFIG","DISTANCE","DEPARTURES_PERFORMED","PASSENGERS","SEATS"',
      ...(year === new Date().getFullYear() ? [7, 8].map((month) => `"BOS","JFK","US",${year},${month},1,187.00,100.00,10100.00,20000.00`) : [])].join('\r\n'),
}));

const testDb = await (await import('../database')).createTestDatabase(`
  insert into countries values ('US', 'United States');
  insert into airports (id, code, name, city, state_code, country_code, closed) values (1, 'BOS', 'BOS', 'Boston, MA', 'MA', 'US', false);
  insert into airport_gates values (1, 110, 'test');
  insert into flight_routes values ('BOS', 'OLD', '2020-01-01', false, 1, false, 1, 1, 1);
`);
await testDb.execute(sql`set role airport_loader`);
state.db = Object.assign(testDb, { $client: { end: async () => {} } }) as never;

const apiMonths = (older: Partial<Record<'flights' | 'passengers' | 'seats', number>>, newest: Partial<Record<'flights' | 'passengers' | 'seats', number>>) =>
  [older, newest].map((changed, place) => ({ airportCode: 'BOS', month: `${YEAR}-0${7 + place}-01`, flights: 100, passengers: 10_100, seats: 20_000, ...changed }));

const load = () => {
  vi.resetModules();
  return import('../../scripts/load-routes');
};
const savedDestinations = async () => (await testDb.select().from(flightRoutes)).map(({ destinationCode }) => destinationCode).sort();

beforeEach(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'table').mockImplementation(() => {});
  await testDb.execute(sql`delete from flight_routes`);
  await testDb.execute(sql`insert into flight_routes values ('BOS', 'OLD', '2020-01-01', false, 1, false, 1, 1, 1)`);
});

test('any difference in an older month stops the load and nothing is saved', async () => {
  state.api = apiMonths({ passengers: 10_101 }, {});
  await expect(load()).rejects.toThrow(`Nothing was saved. BOS ${YEAR}-07-01 passengers differs by 0.01%`);
  expect(await savedDestinations()).toEqual(['OLD']);
});

test('more than 1% in the newest month stops the load, naming every measure', async () => {
  state.api = apiMonths({}, { flights: 98, passengers: 9_999, seats: 20_300 });
  await expect(load()).rejects.toThrow(`Nothing was saved. BOS ${YEAR}-08-01 flights differs by 2.04%, BOS ${YEAR}-08-01 passengers differs by 1.01%, BOS ${YEAR}-08-01 seats differs by 1.48%`);
  expect(await savedDestinations()).toEqual(['OLD']);
});

test.each([[10_050], [10_000]])('a newest month with %i passengers in the API is within the limit, printed and saved', async (passengers) => {
  state.api = apiMonths({}, { passengers });
  await load();
  expect(console.table).toHaveBeenCalledWith([expect.objectContaining({ month: `${YEAR}-08-01`, measure: 'passengers', api: passengers, file: 10_100 })]);
  expect(await savedDestinations()).toEqual(['JFK', 'JFK']);
});
