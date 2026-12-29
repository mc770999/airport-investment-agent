import { expect, test } from 'vitest';
import { compareTraffic, findTooLargeDifferences } from '../../../scripts/lib/compare-traffic';
import { readRoutes } from '../../../scripts/lib/route-file';

const HEADERS = '"ORIGIN","DEST","DEST_COUNTRY","YEAR","MONTH","AIRCRAFT_CONFIG","DISTANCE","DEPARTURES_PERFORMED","PASSENGERS","SEATS"';
const fileWith = (...lines: string[]) => [HEADERS, ...lines].join('\r\n');
const LINES = ['"BOS","VIE","AT",2026,8,1,4000.00,13.00,2431.00,2743.00', '"BOS","JFK","US",2026,8,1,187.00,10.00,900.00,1000.00', '"BOS","JFK","US",2026,8,3,186.00,1.00,50.00,60.00', '"BOS","JFK","US",2026,8,2,187.00,4.00,0.00,0.00', '"BOS","PVD","US",2026,8,1,49.00,0.00,0.00,0.00', '"XXX","BOS","US",2026,8,1,49.00,5.00,1.00,1.00', '"BOS","JFK","US",2026,9,1,187.00,7.00,700.00,800.00'];
const routes = readRoutes(fileWith(...LINES), new Set(['BOS']));

test('airlines on one route are added up, and cargo planes stay apart', () => {
  expect(routes).toEqual([
    { airportCode: 'BOS', destinationCode: 'VIE', month: '2026-08-01', cargo: false, miles: 4000, international: true, flights: 13, passengers: 2431, seats: 2743 },
    { airportCode: 'BOS', destinationCode: 'JFK', month: '2026-08-01', cargo: false, miles: 187, international: false, flights: 11, passengers: 950, seats: 1060 },
    { airportCode: 'BOS', destinationCode: 'JFK', month: '2026-08-01', cargo: true, miles: 187, international: false, flights: 4, passengers: 0, seats: 0 },
    { airportCode: 'BOS', destinationCode: 'JFK', month: '2026-09-01', cargo: false, miles: 187, international: false, flights: 7, passengers: 700, seats: 800 },
  ]);
});

test('an airport with a new code gets it in both directions', () => {
  const renamed = readRoutes(fileWith('"PBI","JFK","US",2026,8,1,1028.00,10.00,900.00,1000.00', '"JFK","PBI","US",2026,8,1,1028.00,10.00,900.00,1000.00'), new Set(['DJT', 'JFK']));
  expect(renamed.map(({ airportCode, destinationCode }) => `${airportCode} ${destinationCode}`)).toEqual(['DJT JFK', 'JFK DJT']);
});

test('every difference with the airport API is listed, and newer months are left out', () => {
  const { kept, newestApiMonth, missing, differences } = compareTraffic(routes, [{ airportCode: 'BOS', month: '2026-08-01', flights: 28, passengers: 2500, seats: 3803 }]);
  expect(newestApiMonth).toBe('2026-08-01');
  expect(kept).toHaveLength(3);
  expect(missing).toEqual([]);
  expect(differences).toEqual([{ airportCode: 'BOS', month: '2026-08-01', measure: 'passengers', api: 2500, file: 3381, percent: expect.closeTo(35.24, 2) }]);
});

test('a month that only one source has is named', () => {
  const { missing } = compareTraffic(routes, [{ airportCode: 'BOS', month: '2026-07-01', flights: 1, passengers: 1, seats: 1 }, { airportCode: 'BOS', month: '2026-09-01', flights: 7, passengers: 700, seats: 800 }]);
  expect(missing).toEqual(['BOS 2026-07-01 is not in the route file', 'BOS 2026-08-01 is not in the airport API']);
});

const difference = (month: string, percent: number) => ({ airportCode: 'BOS', month, measure: 'seats' as const, api: 100, file: 100, percent });

test('the newest month may differ by up to 1%, older months not at all', () => {
  const differences = [difference('2026-08-01', 0.99), difference('2026-08-01', 1), difference('2026-08-01', 1.01), difference('2026-07-01', 0.001)];
  expect(findTooLargeDifferences(differences, '2026-08-01')).toEqual(differences.slice(2));
});
