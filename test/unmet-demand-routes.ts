const MONTHS = ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08'];

const route = (airport: string, destination: string, month: string, flights: number, passengers: number, seats: number, cargo = false) =>
  `('${airport}', '${destination}', '${month}-01', ${cargo}, 500, false, ${flights}, ${passengers}, ${seats})`;

const everyMonth = (airport: string, destination: string, passengers: number, seats: number, flights = 100) =>
  MONTHS.map((month) => route(airport, destination, month, flights, passengers, seats));

const ROUTES = [
  ...everyMonth('SFO', 'EWR', 9_000, 10_000),
  ...everyMonth('SFO', 'LAX', 7_000, 10_000),
  ...MONTHS.map((month) => route('SFO', 'SEA', month, 100, month === '2026-06' ? 18_000 : 16_000, 20_000)),
  route('SFO', 'RNO', '2026-08', 19, 1_000, 1_000),
  route('SFO', 'ANC', '2026-08', 100, 1_000, 1_000, true),
  route('SFO', 'PDX', '2026-08', 100, 0, 0),
  route('SFO', 'BOS', '2025-08', 100, 5_000, 5_000),
  ...everyMonth('OAK', 'SEA', 30_000, 40_000),
  ...everyMonth('SJC', 'SEA', 10_000, 12_000),
  ...everyMonth('LAX', 'SEA', 900_000, 1_000_000),
  ...everyMonth('ATL', 'SEA', 850_000, 1_000_000),
  ...everyMonth('DEN', 'SEA', 750_000, 1_000_000),
  ...everyMonth('HVN', 'SEA', 500, 600, 19),
];

const AIRPORTS = [
  ['SFO', 'San Francisco, CA', 'CA', 37.62, -122.38], ['OAK', 'Oakland, CA', 'CA', 37.72, -122.22], ['SJC', 'San Jose, CA', 'CA', 37.36, -121.93],
  ['LAX', 'Los Angeles, CA', 'CA', 33.94, -118.41], ['ATL', 'Atlanta, GA', 'GA', 33.64, -84.43], ['DEN', 'Denver, CO', 'CO', 39.86, -104.67],
  ['HVN', 'New Haven, CT', 'CT', 41.26, -72.89], ['BOS', 'Boston, MA', 'MA', 42.36, -71.01], ['SEA', 'Seattle, WA', 'WA', null, null],
] as const;

const DELAYS: [airport: string, late: number][] = [['SFO', 30], ['LAX', 20], ['ATL', 10]];

export const UNMET_DEMAND = `
  insert into countries values ('US', 'United States') on conflict do nothing;
  insert into airports (id, code, name, city, state_code, country_code, latitude, longitude, closed) values
    ${AIRPORTS.map(([code, city, state, latitude, longitude], id) => `(${400 + id}, '${code}', '${code}', '${city}', '${state}', 'US', ${latitude}, ${longitude}, false)`)},
    (420, 'EWR', 'EWR', 'Newark, NJ', 'NJ', 'US', 40.69, -74.17, false);
  insert into airport_gates values ${AIRPORTS.map((_, id) => `(${400 + id}, 10, 'test')`)};
  insert into flight_routes values ${ROUTES};
  insert into flight_delays values ${DELAYS.flatMap(([code, late]) => MONTHS.map((month) => `('${code}', 'SEA', '${month}-01', 100, ${late}, 0, 0, ${late * 30}, 100, ${late * 10})`))};
  refresh materialized view airport_congestion;
  refresh materialized view route_monthly_passengers;
`;
