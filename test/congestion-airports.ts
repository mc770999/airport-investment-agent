type Delays = { departures: number; late: number; waiting: number; arrivals: number; airTraffic: number; months?: number };
type TestAirport = { code: string; city: string; state: string; passengerTakeoffs: number; cargoTakeoffs: number; runways: number[]; delays?: Delays };

const LAX: TestAirport = {
  code: 'LAX', city: 'Los Angeles, CA', state: 'CA', passengerTakeoffs: 254_419, cargoTakeoffs: 12_431, runways: [12_923, 12_091, 10_885, 8_926],
  delays: { departures: 188_270, late: 38_776, waiting: 1_383_996, arrivals: 187_980, airTraffic: 416_653 },
};

const SNA: TestAirport = {
  code: 'SNA', city: 'Santa Ana, CA', state: 'CA', passengerTakeoffs: 50_836, cargoTakeoffs: 611, runways: [5_700, 2_887],
  delays: { departures: 44_736, late: 9_188, waiting: 344_308, arrivals: 44_679, airTraffic: 81_744 },
};

const AIRPORTS: TestAirport[] = [
  LAX, SNA,
  { code: 'HVN', city: 'New Haven, CT', state: 'CT', passengerTakeoffs: 5_000, cargoTakeoffs: 0, runways: [5_600] },
  { code: 'BUR', city: 'Burbank, CA', state: 'CA', passengerTakeoffs: 30_000, cargoTakeoffs: 0, runways: [5_000, 4_999], delays: { departures: 9_000, late: 900, waiting: 27_000, arrivals: 9_000, airTraffic: 45_000, months: 9 } },
  { code: 'PQI', city: 'Presque Isle, ME', state: 'ME', passengerTakeoffs: 700, cargoTakeoffs: 0, runways: [4_999] },
];

const MONTHS = ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08'];

const partOf = (total: number, month: number, months: number) => Math.floor(total / months) + (month < total % months ? 1 : 0);

const routeRows = ({ code, passengerTakeoffs, cargoTakeoffs }: TestAirport) =>
  MONTHS.flatMap((month, i) => [false, true].filter((cargo) => (cargo ? cargoTakeoffs : passengerTakeoffs) > 0).map((cargo) => `('${code}', 'JFK', '${month}-01', ${cargo}, 100, false, ${partOf(cargo ? cargoTakeoffs : passengerTakeoffs, i, MONTHS.length)}, 0, 0)`));

const delayRows = ({ code, delays }: TestAirport) => {
  if (!delays) return [];
  const months = delays.months ?? MONTHS.length;
  return MONTHS.slice(-months).map((month, i) => {
    const part = (total: number) => partOf(total, i, months);
    return `('${code}', 'JFK', '${month}-01', ${part(delays.departures)}, ${part(delays.late)}, 0, 0, ${part(delays.waiting)}, ${part(delays.arrivals)}, ${part(delays.airTraffic)})`;
  });
};

export const CONGESTION_AIRPORTS = `
  insert into countries values ('US', 'United States') on conflict do nothing;
  insert into airports (id, code, name, city, state_code, country_code, closed) values
    ${AIRPORTS.map(({ code, city, state }, id) => `(${300 + id}, '${code}', '${code}', '${city}', '${state}', 'US', false)`)},
    (320, 'BOS', 'BOS', 'Boston, MA', 'MA', 'US', false);
  insert into airport_gates values ${AIRPORTS.map((_, id) => `(${300 + id}, 10, 'test')`)}, (320, 10, 'test');
  insert into flight_routes values ${AIRPORTS.flatMap(routeRows)};
  insert into flight_delays values ${AIRPORTS.flatMap(delayRows)};
  insert into runways values ${AIRPORTS.flatMap(({ code, runways }) => runways.map((feet, i) => `('${code}', '${i}', ${feet}, 150, 'test')`))};
  refresh materialized view airport_congestion;
`;
