import { downloadTable } from './transtats.ts';

export const ROUTES_TABLE = 'gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45';
const COLUMNS = ['DEPARTURES_PERFORMED', 'SEATS', 'PASSENGERS', 'DISTANCE', 'ORIGIN_AIRPORT_ID', 'DEST_AIRPORT_ID', 'AIRCRAFT_CONFIG', 'YEAR', 'MONTH'];
const CARGO_AIRCRAFT = '2';

export type RouteMonth = { origin_id: number; destination_id: number; month: string; cargo_only: boolean; miles: number; departures: number; passengers: number; seats: number };

export async function fetchRouteMonths(year: string): Promise<RouteMonth[]> {
  const csv = await downloadTable({ table: ROUTES_TABLE, file: 'T_T100_SEGMENT_ALL_CARRIER.csv', columns: COLUMNS, year });
  const [headers, ...lines] = csv.replaceAll('"', '').trim().split(/\r?\n/).map((line) => line.split(','));
  const place = Object.fromEntries(headers.map((header, i) => [header, i]));
  const routes = new Map<string, RouteMonth>();

  for (const line of lines) {
    const number = (column: string) => Number(line[place[column]]);
    const month = `${line[place.YEAR]}-${line[place.MONTH].padStart(2, '0')}-01`;
    const cargoOnly = line[place.AIRCRAFT_CONFIG] === CARGO_AIRCRAFT;
    const key = [number('ORIGIN_AIRPORT_ID'), number('DEST_AIRPORT_ID'), month, cargoOnly].join();
    const route = routes.get(key) ?? {
      origin_id: number('ORIGIN_AIRPORT_ID'), destination_id: number('DEST_AIRPORT_ID'), month, cargo_only: cargoOnly, miles: number('DISTANCE'), departures: 0, passengers: 0, seats: 0,
    };
    route.departures += number('DEPARTURES_PERFORMED');
    route.passengers += number('PASSENGERS');
    route.seats += number('SEATS');
    routes.set(key, route);
  }
  return [...routes.values()].filter(({ departures }) => departures > 0);
}
