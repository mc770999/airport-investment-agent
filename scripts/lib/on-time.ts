import { loadSettings } from './config.ts';
import { downloadParts } from './download-parts.ts';
import { unzipBytes } from './zip.ts';

export const ON_TIME_FILES = 'https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present';
const COLUMNS = ['OriginAirportID', 'DestAirportID', 'CRSDepTime', 'CRSArrTime', 'DepDel15', 'TaxiOut', 'NASDelay', 'Cancelled'];
const LINE_END = 10;

type Hour = { departures: number; late_departures: number; taxi_out_minutes: number; cancelled: number; arrivals: number; air_traffic_delay_minutes: number };

function cellsOf(line: string) {
  const cells: string[] = [];
  let start = 0;
  let quoted = false;
  for (let i = 0; i <= line.length; i++) {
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

const hourOf = (time: string) => Math.floor(Number(time) / 100) % 24;

export function summariseFlights(file: Buffer, month: string) {
  const lines = linesOf(file);
  const headers = cellsOf(lines.next().value ?? '');
  const places = COLUMNS.map((column) => headers.indexOf(column));
  if (places.includes(-1)) throw new Error(`The on-time file no longer has ${COLUMNS.filter((_, i) => places[i] < 0).join(', ')}`);

  const hours = new Map<string, Hour>();
  const taxiTimes = new Map<string, number[]>();
  let flights = 0;
  const hourAt = (airport: string, hour: number) => {
    const key = `${airport} ${hour}`;
    const found = hours.get(key) ?? { departures: 0, late_departures: 0, taxi_out_minutes: 0, cancelled: 0, arrivals: 0, air_traffic_delay_minutes: 0 };
    hours.set(key, found);
    return found;
  };

  for (const line of lines) {
    if (!line) continue;
    const cells = cellsOf(line);
    const [origin, destination, leaves, arrives, late, taxiOut, airTrafficDelay, cancelled] = places.map((place) => cells[place]);
    flights++;
    const departure = hourAt(origin, hourOf(leaves));
    if (Number(cancelled) === 1) {
      departure.cancelled++;
      continue;
    }
    departure.departures++;
    departure.late_departures += Number(late);
    departure.taxi_out_minutes += Number(taxiOut);
    const times = taxiTimes.get(origin);
    if (times) times.push(Number(taxiOut));
    else taxiTimes.set(origin, [Number(taxiOut)]);
    const arrival = hourAt(destination, hourOf(arrives));
    arrival.arrivals++;
    arrival.air_traffic_delay_minutes += Number(airTrafficDelay);
  }

  return {
    flights,
    hours: [...hours].map(([key, hour]) => ({ airport_id: Number(key.split(' ')[0]), month, hour: Number(key.split(' ')[1]), ...hour })),
    quietTaxi: [...taxiTimes].map(([airport, times]) => ({ airport_id: Number(airport), month, minutes: times.sort((a, b) => a - b)[Math.floor(times.length * loadSettings.onTime.quietTaxiShare)] })),
  };
}

export async function fetchOnTime(month: string) {
  const [year, number] = month.split('-').map(Number);
  const zip = await downloadParts(`${ON_TIME_FILES}_${year}_${number}.zip`);
  return summariseFlights(unzipBytes(zip, `On_Time_Reporting_Carrier_On_Time_Performance_(1987_present)_${year}_${number}.csv`), month);
}
