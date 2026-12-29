type Route = [destination: string, miles: number, flights: number, kind: 'passenger' | 'cargo' | 'withoutSeats', month?: string];

const ROUTES: Route[] = [
  ['SEA', 1448, 30_000, 'passenger', '2025-09-01'], ['SEA', 1449, 4_353, 'passenger'], ['ANC', 0, 80, 'passenger'], ['PHX', 2400, 2_037, 'passenger'],
  ['ORD', 2846, 2_917, 'passenger'], ['KOA', 3000, 136, 'passenger'], ['EWR', 3370, 300, 'passenger'], ['ATL', 3417, 600, 'passenger'], ['MCO', 3830, 82, 'passenger'], ['FRA', 4600, 244, 'passenger'],
  ['SEA', 1448, 12_921, 'cargo'], ['ANC', 0, 200, 'cargo'], ['LAX', 2345, 2_094, 'cargo'], ['ORD', 2846, 7_484, 'cargo'], ['NRT', 3430, 10_430, 'cargo'],
  ['PVG', 3700, 3_815, 'cargo'], ['HKG', 5073, 5_000, 'cargo'], ['TPE', 4664, 4_585, 'cargo'],
  ['HKG', 5073, 416, 'withoutSeats'], ['SEA', 1448, 11, 'withoutSeats', '2026-07-01'],
  ['FRA', 4600, 90_000, 'passenger', '2025-08-01'],
];

const routeRow = (airport: string) => ([destination, miles, flights, kind, month = '2026-08-01']: Route) =>
  `('${airport}', '${destination}', '${month}', ${kind === 'cargo'}, ${miles}, false, ${flights}, 0, ${kind === 'passenger' ? flights * 100 : 0})`;

const AIRPORTS = [
  ['ANC', 'Anchorage, AK', 'AK'], ['DJT', 'West Palm Beach, FL', 'FL'], ['ATL', 'Atlanta, GA', 'GA'], ['SEA', 'Seattle, WA', 'WA'],
] as const;

export const ANCHORAGE = `
  insert into countries values ('US', 'United States'), ('JP', 'Japan') on conflict do nothing;
  insert into airports (id, code, name, city, state_code, country_code, closed) values
    ${AIRPORTS.map(([code, city, state], id) => `(${200 + id}, '${code}', '${code}', '${city}', '${state}', 'US', false)`)},
    (220, 'NRT', 'NRT', 'Tokyo, Japan', null, 'JP', false), (221, 'BET', 'BET', 'Bethel, AK', 'AK', 'US', false);
  insert into airport_gates values (200, 30, 'test'), (201, 20, 'test');
  insert into flight_routes values ${ROUTES.map(routeRow('ANC'))};
  insert into flight_routes values ${routeRow('SEA')(['ANC', 1448, 10, 'passenger'])};
  refresh materialized view route_annual_totals;
`;
