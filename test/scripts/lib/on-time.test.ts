import { expect, test, vi } from 'vitest';
import { findNewestPublishedMonth, monthsToLoad, readDelays } from '../../../scripts/lib/on-time';

const HEADERS = '"Year","Month","Origin","OriginCityName","Dest","DepDel15","TaxiOut","Cancelled","Diverted","NASDelay",';

type Flight = { origin: string; dest: string; late?: string; gateToTakeoff?: string; cancelled?: number; diverted?: number; airTrafficDelay?: string };

const line = ({ origin, dest, late = '0.00', gateToTakeoff = '10.00', cancelled = 0, diverted = 0, airTrafficDelay = '' }: Flight) =>
  `2026,8,"${origin}","Santa Ana, CA","${dest}",${late},${gateToTakeoff},${cancelled}.00,${diverted}.00,${airTrafficDelay},`;

const read = (flights: Flight[], airports: string[]) => readDelays(Buffer.from([HEADERS, ...flights.map(line)].join('\r\n') + '\r\n'), '2026-08-01', new Set(airports));

const departures = (dest: string, minutes: number[]) => minutes.map((value) => ({ origin: 'SNA', dest, gateToTakeoff: `${value}.00` }));

test('waiting is the time from gate to takeoff above the quiet-time value of the airport, and adds up over its routes', () => {
  const { flights, rows } = read([...departures('SFO', [8, 9, 10, 11, 12]), ...departures('PHX', [13, 14, 15, 16, 17, 30])], ['SNA']);
  expect(flights).toBe(11);
  expect(rows.map(({ destinationCode, departures, gateToTakeoffMinutes, waitingMinutes }) => [destinationCode, departures, gateToTakeoffMinutes, waitingMinutes])).toEqual([
    ['SFO', 5, 50, 5], ['PHX', 6, 105, 51],
  ]);
});

test('late, cancelled, diverted and arriving flights are counted where they belong', () => {
  const { rows } = read([
    { origin: 'SNA', dest: 'SFO', late: '1.00' },
    { origin: 'SNA', dest: 'SFO', cancelled: 1, late: '', gateToTakeoff: '40.00' },
    { origin: 'SFO', dest: 'SNA', airTrafficDelay: '25.00' },
    { origin: 'SFO', dest: 'SNA' },
    { origin: 'SFO', dest: 'SNA', diverted: 1, airTrafficDelay: '99.00' },
    { origin: 'SFO', dest: 'SNA', cancelled: 1, gateToTakeoff: '' },
  ], ['SNA']);
  expect(rows).toEqual([{
    airportCode: 'SNA', destinationCode: 'SFO', month: '2026-08-01', departures: 1, lateDepartures: 1, cancelled: 1,
    gateToTakeoffMinutes: 10, waitingMinutes: 0, arrivals: 2, airTrafficDelayMinutes: 25,
  }]);
});

test('an airport without measured flights gets no rows', () => {
  expect(read([{ origin: 'SNA', dest: 'SFO', cancelled: 1, gateToTakeoff: '' }], ['SNA', 'HVN']).rows).toEqual([]);
});

test('an airport with a new code gets it in both columns', () => {
  const { rows } = read([{ origin: 'PBI', dest: 'JFK' }, { origin: 'JFK', dest: 'PBI' }], ['DJT', 'JFK']);
  expect(rows.map(({ airportCode, destinationCode }) => `${airportCode} ${destinationCode}`).sort()).toEqual(['DJT JFK', 'JFK DJT']);
});

test('a file with a missing column or another month is refused', () => {
  expect(() => readDelays(Buffer.from('"Year","Month"\n'), '2026-08-01', new Set())).toThrow('no longer has Origin');
  expect(() => readDelays(Buffer.from([HEADERS, line({ origin: 'SNA', dest: 'SFO' })].join('\n')), '2026-07-01', new Set())).toThrow('another month');
});

test('the loaded months include 12 that the routes have, and every newer published month', () => {
  const months = monthsToLoad('2026-10-01', '2026-08-01');
  expect([months[0], months.at(-1), months.length]).toEqual(['2025-09-01', '2026-10-01', 14]);
  const behind = monthsToLoad('2026-08-01', '2026-09-01');
  expect([behind[0], behind.at(-1), behind.length]).toEqual(['2025-09-01', '2026-08-01', 12]);
});

test('the newest published month is found by asking the server for its file', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (address: string) => {
    asked.push(address.slice(address.indexOf('present')));
    return new Response(null, { status: address.endsWith('_2026_10.zip') ? 200 : 404 });
  });
  expect(await findNewestPublishedMonth(new Date('2026-12-29'))).toBe('2026-10-01');
  expect(asked).toEqual(['present_2026_12.zip', 'present_2026_11.zip', 'present_2026_10.zip']);
  vi.unstubAllGlobals();
});
