import { expect, test, vi } from 'vitest';
import { createZip } from '../../zip.ts';
import { fetchAirportMonths } from '../../../scripts/lib/airport-months.ts';
import { fetchForecasts } from '../../../scripts/lib/faa-forecast.ts';
import { fetchAgain } from '../../../scripts/lib/fetch-again.ts';
import { fetchRouteMonths } from '../../../scripts/lib/route-months.ts';
import { downloadTable } from '../../../scripts/lib/transtats.ts';

vi.mock('../../../scripts/lib/fetch-again.ts', () => ({ fetchAgain: vi.fn() }));
vi.mock('../../../scripts/lib/transtats.ts', () => ({ downloadTable: vi.fn() }));

test('the forecast sums every passenger column', async () => {
  const columns = ['locid', 'ayear', 'scenario', 'aac', 'aat', 'commuter', 'us_flag', 'frgn_flag', 'ga'];
  const rows = [columns, ['BOS', 2026, 1, 1, 20, 300, 4000, 50000, 9], ['BOS', 2018, 0, 1, 1, 1, 1, 1, 0], ['PBI', 2025, 0, 2, 0, 0, 0, 0, 0], ['XXX', 2026, 1, 0, 0, 0, 0, 0, 9]];
  const cells = (row: (string | number)[]) => row.map((value, i) => `<x:c r="${String.fromCharCode(65 + i)}1"><x:v>${value}</x:v></x:c>`).join('');
  const sheet = createZip({ 'xl/worksheets/sheet1.xml': rows.map((row) => `<x:row r="1">${cells(row)}</x:row>`).join('') });
  vi.mocked(fetchAgain).mockResolvedValue(new Response(new Uint8Array(createZip({ 'Enplanements.xlsx': sheet }))));

  expect(await fetchForecasts()).toEqual([
    { code: 'BOS', year: 2026, isForecast: true, passengers: 54321 },
    { code: 'DJT', year: 2025, isForecast: false, passengers: 2 },
  ]);
});

test('route rows are summed by route, month and cargo flag', async () => {
  const header = '"DEPARTURES_PERFORMED","SEATS","PASSENGERS","DISTANCE","ORIGIN_AIRPORT_ID","DEST_AIRPORT_ID","AIRCRAFT_CONFIG","YEAR","MONTH",';
  vi.mocked(downloadTable).mockResolvedValue([header, '2,200,150,500,1,2,1,2026,3,', '3,300,250,500,1,2,1,2026,3,', '1,0,0,500,1,2,2,2026,3,', '4,400,300,500,1,2,1,2026,11,', '0,100,0,500,2,1,1,2026,3,'].join('\r\n'));

  const route = { origin_id: 1, destination_id: 2, month: '2026-03-01', cargo_only: false, miles: 500 };
  expect(await fetchRouteMonths('2026')).toEqual([
    { ...route, departures: 5, seats: 500, passengers: 400 },
    { ...route, cargo_only: true, departures: 1, seats: 0, passengers: 0 },
    { ...route, month: '2026-11-01', departures: 4, seats: 400, passengers: 300 },
  ]);
});

test('airport months read every year and count empty values as zero', async () => {
  vi.mocked(fetchAgain).mockImplementation(async () =>
    Response.json([{ origin_airport_id: '7', reporting_month: '2026-03-01T00:00:00.000', total_departures: '5', total_passengers: '400', outbound_international_1: '30' }]),
  );
  const months = await fetchAirportMonths(2020);
  expect(months).toHaveLength(2);
  expect(months[0]).toEqual({ airport_id: 7, month: '2026-03-01', departures: 5, passengers: 400, seats: 0, international_passengers: 30 });
});
