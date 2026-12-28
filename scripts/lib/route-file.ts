import { downloadTable } from './transtats.ts';

const ROUTES = {
  table: 'gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45',
  file: 'T_T100_SEGMENT_ALL_CARRIER.csv',
  columns: ['ORIGIN', 'DEST', 'DEST_COUNTRY', 'YEAR', 'MONTH', 'AIRCRAFT_CONFIG', 'DISTANCE', 'DEPARTURES_PERFORMED', 'PASSENGERS', 'SEATS'],
};
const CARGO_PLANE = '2';

export type RouteMonth = { airportCode: string; destinationCode: string; month: string; cargo: boolean; miles: number; international: boolean; flights: number; passengers: number; seats: number };

export const downloadRouteFile = (year: number) => downloadTable({ ...ROUTES, year });

export function readRoutes(csv: string, airports: Set<string>): RouteMonth[] {
  const [headers, ...lines] = csv.replaceAll('"', '').trim().split(/\r?\n/).map((line) => line.split(','));
  const place = Object.fromEntries(headers.map((header, i) => [header, i]));
  const routes = new Map<string, RouteMonth>();

  for (const line of lines) {
    const text = (column: string) => line[place[column]];
    const flights = Number(text('DEPARTURES_PERFORMED'));
    if (!airports.has(text('ORIGIN')) || flights === 0) continue;

    const month = `${text('YEAR')}-${text('MONTH').padStart(2, '0')}-01`;
    const cargo = text('AIRCRAFT_CONFIG') === CARGO_PLANE;
    const key = [text('ORIGIN'), text('DEST'), month, cargo].join();
    const route = routes.get(key) ?? {
      airportCode: text('ORIGIN'), destinationCode: text('DEST'), month, cargo, miles: 0, international: text('DEST_COUNTRY') !== 'US', flights: 0, passengers: 0, seats: 0,
    };
    route.miles = Math.max(route.miles, Number(text('DISTANCE')));
    route.flights += flights;
    route.passengers += Number(text('PASSENGERS'));
    route.seats += Number(text('SEATS'));
    routes.set(key, route);
  }
  return [...routes.values()];
}
