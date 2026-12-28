import { fetchAgain } from './fetch-again.ts';
import { unzipFile } from './zip.ts';

const PAGE = 'https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45';
const FILE = 'T_T100_SEGMENT_ALL_CARRIER.csv';
const COLUMNS = ['ORIGIN', 'DEST', 'DEST_COUNTRY', 'YEAR', 'MONTH', 'AIRCRAFT_CONFIG', 'DISTANCE', 'DEPARTURES_PERFORMED', 'PASSENGERS', 'SEATS'];
const CARGO_PLANE = '2';

export type RouteMonth = { airportCode: string; destinationCode: string; month: string; cargo: boolean; miles: number; international: boolean; flights: number; passengers: number; seats: number };

const attribute = (tag: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1] ?? '';

export async function downloadRouteFile(year: number) {
  const page = await fetchAgain(PAGE);
  const html = page.body.toString('utf8');
  const offered = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*>/g)].map(([tag]) => attribute(tag, 'name'));
  const missing = COLUMNS.filter((column) => !offered.includes(column));
  if (missing.length > 0) throw new Error(`The route file no longer has ${missing}`);

  const form = new URLSearchParams();
  for (const [tag] of html.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) form.set(attribute(tag, 'name'), attribute(tag, 'value').replaceAll('&amp;', '&'));
  for (const [, name] of html.matchAll(/<select[^>]*name="([^"]*)"/g)) form.set(name, name === 'cboYear' ? String(year) : 'All');
  for (const column of COLUMNS) form.set(column, 'on');
  form.set('chkDownloadZip', 'on');
  form.set('btnDownload', 'Download');

  const cookie = page.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
  const zip = await fetchAgain(PAGE, { method: 'POST', headers: { cookie, referer: PAGE }, body: form });
  return unzipFile(zip.body, FILE);
}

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
