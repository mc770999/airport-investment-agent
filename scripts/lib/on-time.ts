import { airportSettings } from '../../src/server/modules/airports/config.ts';
import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';
import { NEW_CODES } from './route-file.ts';
import { unzipBytes } from './zip.ts';

const ON_TIME_FILES = 'https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present';
const COLUMNS = ['Year', 'Month', 'Origin', 'Dest', 'DepDel15', 'TaxiOut', 'Cancelled', 'Diverted', 'NASDelay'];
const LINE_END = 10;

export type FlightDelay = {
  airportCode: string; destinationCode: string; month: string; departures: number; lateDepartures: number; cancelled: number;
  gateToTakeoffMinutes: number; waitingMinutes: number; arrivals: number; airTrafficDelayMinutes: number;
};

type Airport = { routes: Map<string, FlightDelay>; gateToTakeoffTimes: number[] };

const partsOf = (month: string) => month.split('-').map(Number);

const addMonths = (month: string, count: number) => {
  const [year, number] = partsOf(month);
  return new Date(Date.UTC(year, number - 1 + count)).toISOString().slice(0, 10);
};

const fileEndingOf = (month: string) => partsOf(month).slice(0, 2).join('_');

const addressOf = (month: string) => `${ON_TIME_FILES}_${fileEndingOf(month)}.zip`;

async function isPublished(month: string) {
  const { maxAttempts, waitMs, timeoutMs } = loadSettings.request;
  for (let attempt = 1; ; attempt++) {
    try {
      const { status } = await fetch(addressOf(month), { method: 'HEAD', signal: AbortSignal.timeout(timeoutMs) });
      if (status === 200 || status === 404) return status === 200;
      throw new Error(`The on-time server answered ${status}`);
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

export async function findNewestPublishedMonth(today: Date) {
  const thisMonth = today.toISOString().slice(0, 7) + '-01';
  for (let back = 0; back < loadSettings.delays.searchedMonths; back++) {
    const month = addMonths(thisMonth, -back);
    if (await isPublished(month)) return month;
  }
  throw new Error(`No on-time file in the last ${loadSettings.delays.searchedMonths} months`);
}

export function monthsToLoad(newestPublished: string, newestRouteMonth: string) {
  const newestShared = newestPublished < newestRouteMonth ? newestPublished : newestRouteMonth;
  const months: string[] = [];
  for (let month = addMonths(newestShared, 1 - loadSettings.delays.loadedMonths); month <= newestPublished; month = addMonths(month, 1)) months.push(month);
  return months;
}

export const downloadOnTimeFile = async (month: string) => (await fetchAgain(addressOf(month))).body;

export const unzipOnTimeFile = (zip: Buffer, month: string) => unzipBytes(zip, `On_Time_Reporting_Carrier_On_Time_Performance_(1987_present)_${fileEndingOf(month)}.csv`);

function cellsOf(line: string, count = Infinity) {
  const cells: string[] = [];
  let start = 0;
  let quoted = false;
  for (let i = 0; i <= line.length && cells.length < count; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (i === line.length || (line[i] === ',' && !quoted)) {
      cells.push(line.slice(start, i).replaceAll('"', ''));
      start = i + 1;
    }
  }
  return cells;
}

function* linesOf(file: Buffer) {
  let start = 0;
  while (start < file.length) {
    const end = file.indexOf(LINE_END, start);
    const stop = end < 0 ? file.length : end;
    yield file.toString('latin1', start, stop).trimEnd();
    start = stop + 1;
  }
}

function percentileOfCounts(counts: number[], percentile: number) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const rank = Math.ceil((total * percentile) / 100);
  let seen = 0;
  return counts.findIndex((count) => (seen += count) >= rank && seen > 0);
}

function routeOf(found: Map<string, Airport>, airportCode: string, destinationCode: string, month: string) {
  const airport = found.get(airportCode) ?? { routes: new Map<string, FlightDelay>(), gateToTakeoffTimes: [] };
  found.set(airportCode, airport);
  const route = airport.routes.get(destinationCode) ?? {
    airportCode, destinationCode, month, departures: 0, lateDepartures: 0, cancelled: 0, gateToTakeoffMinutes: 0, waitingMinutes: 0, arrivals: 0, airTrafficDelayMinutes: 0,
  };
  airport.routes.set(destinationCode, route);
  return { airport, route };
}

export function readDelays(file: Buffer, month: string, airports: Set<string>) {
  const lines = linesOf(file);
  const headers = cellsOf(lines.next().value ?? '');
  const places = COLUMNS.map((column) => headers.indexOf(column));
  const missing = COLUMNS.filter((_, i) => places[i] < 0);
  if (missing.length > 0) throw new Error(`The on-time file no longer has ${missing.join(', ')}`);

  const needed = Math.max(...places) + 1;
  const [wantedYear, wantedMonth] = partsOf(month);
  const found = new Map<string, Airport>();
  let flights = 0;

  for (const line of lines) {
    if (!line) continue;
    const cells = cellsOf(line, needed);
    const [year, number, originCode, destCode, late, gateToTakeoff, cancelled, diverted, airTrafficDelay] = places.map((place) => cells[place]);
    if (Number(year) !== wantedYear || Number(number) !== wantedMonth) throw new Error(`The file for ${month} has a flight of another month`);
    flights++;
    const origin = NEW_CODES[originCode] ?? originCode;
    const destination = NEW_CODES[destCode] ?? destCode;
    const wasCancelled = Number(cancelled) === 1;

    if (airports.has(origin)) {
      const { airport, route } = routeOf(found, origin, destination, month);
      if (wasCancelled) route.cancelled++;
      else if (gateToTakeoff !== '') {
        const minutes = Math.round(Number(gateToTakeoff));
        route.departures++;
        route.lateDepartures += Number(late);
        route.gateToTakeoffMinutes += minutes;
        airport.gateToTakeoffTimes[minutes] = (airport.gateToTakeoffTimes[minutes] ?? 0) + 1;
      }
    }
    if (airports.has(destination) && !wasCancelled && Number(diverted) !== 1) {
      const { route } = routeOf(found, destination, origin, month);
      route.arrivals++;
      route.airTrafficDelayMinutes += Math.round(Number(airTrafficDelay));
    }
  }

  let rows: FlightDelay[] = [];
  for (const { routes, gateToTakeoffTimes } of found.values()) {
    const ofAirport = [...routes.values()];
    if (!ofAirport.some(({ departures, arrivals }) => departures > 0 || arrivals > 0)) continue;
    const quiet = percentileOfCounts(Array.from(gateToTakeoffTimes, (count) => count ?? 0), airportSettings.congestion.waiting.quietPercentile);
    for (const route of ofAirport) route.waitingMinutes = route.departures === 0 ? 0 : route.gateToTakeoffMinutes - quiet * route.departures;
    rows = rows.concat(ofAirport);
  }
  return { flights, rows };
}
