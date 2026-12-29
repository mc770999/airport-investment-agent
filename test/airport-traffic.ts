type Years = [number, number, number, number];

const NEWEST_MONTH = Date.UTC(2026, 7);

export const routeRow = (code: string, month: string, passengers: number, seats: number, destination = 'XXX', cargo = false) =>
  `('${code}', '${destination}', '${month}', ${cargo}, 500, false, 1, ${passengers}, ${seats})`;

export const fillRoutes = (rows: string[]) => `insert into flight_routes values ${rows.join(', ')}; refresh materialized view airport_annual_traffic;`;

const monthBefore = (back: number) => {
  const month = new Date(NEWEST_MONTH);
  month.setUTCMonth(month.getUTCMonth() - back);
  return month.toISOString().slice(0, 10);
};

export function trafficRows(code: string, passengers: Years, seatsFilled: number) {
  return Array.from({ length: 48 }, (_, back) => {
    const monthly = passengers[3 - Math.floor(back / 12)] / 12;
    return routeRow(code, monthBefore(back), monthly, Math.round(monthly / seatsFilled));
  }).join(', ');
}

const AIRPORTS = [
  ['BOS', 'Boston, MA', 110], ['BDL', 'Hartford, CT', 22], ['PVD', 'Providence, RI', 24], ['PWM', 'Portland, ME', 11], ['HVN', 'New Haven, CT', 3], ['BTV', 'Burlington, VT', 10],
  ['MHT', 'Manchester, NH', 14], ['BGR', 'Bangor, ME', 7], ['ORH', 'Worcester, MA', 6], ['PQI', 'Presque Isle/Houlton, ME', 1], ['AUG', 'Augusta/Waterville, ME', 1],
] as const;

const airportRow = (id: number, code: string, city: string, closed = false) => `(${id}, '${code}', '${code}', '${city}', '${city.slice(-2)}', 'US', ${closed})`;

export const NEW_ENGLAND = `
  insert into countries values ('US', 'United States');
  insert into airports (id, code, name, city, state_code, country_code, closed) values
    ${AIRPORTS.map(([code, city], id) => airportRow(id, code, city))}, ${airportRow(90, 'ACK', 'Nantucket, MA')}, ${airportRow(91, 'JFK', 'New York, NY')}, ${airportRow(92, 'OLD', 'Closed, MA', true)};
  insert into airport_gates values ${AIRPORTS.map(([, , gates], id) => `(${id}, ${gates}, 'test')`)}, (91, 128, 'test'), (92, 5, 'test');
`;
