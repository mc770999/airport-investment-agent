import { sql } from 'drizzle-orm';
import { expect, test } from 'vitest';
import { airportCongestion } from '@/server/modules/airports/tables';
import { createTestDatabase } from '../../../database';

const db = await createTestDatabase(`
  insert into flight_routes
  select airport, 'JFK', month, cargo, 100, false, case when cargo then 2 else 10 end, 0, 0
  from generate_series('2025-01-01'::date, '2026-08-01', interval '1 month') month, (values ('LAX'), ('HVN')) airports (airport), (values (false), (true)) kind (cargo);
  insert into flight_delays
  select 'LAX', destination, month, 10, 2, 1, 200, 50, 9, 30
  from generate_series('2025-01-01'::date, '2026-10-01', interval '1 month') month, (values ('JFK'), ('SFO')) routes (destination);
  insert into runways values ('LAX', '06L/24R', 8926, 150, 'test'), ('LAX', '07L/25R', 12923, 150, 'test'), ('HVN', '02/20', 5600, 150, 'test');
  refresh materialized view airport_congestion;
`);
const rows = await db.select().from(airportCongestion).orderBy(airportCongestion.airportCode);

test('an airport gets the sums of the last 12 months that delays and routes both have', () => {
  expect(rows[1]).toEqual({
    airportCode: 'LAX', firstMonth: '2025-09-01', newestMonth: '2026-08-01', monthsWithDelayData: 12, measuredDepartures: 240, lateDepartures: 48, cancelled: 24,
    waitingMinutes: 1200, arrivals: 216, airTrafficDelayMinutes: 720, takeoffs: 144, passengerTakeoffs: 120, runwayLengths: [12923, 8926],
  });
});

test('an airport without delay data has no delay numbers, not zeros', () => {
  expect(rows[0]).toEqual({
    airportCode: 'HVN', firstMonth: '2025-09-01', newestMonth: '2026-08-01', monthsWithDelayData: 0, measuredDepartures: null, lateDepartures: null, cancelled: null,
    waitingMinutes: null, arrivals: null, airTrafficDelayMinutes: null, takeoffs: 144, passengerTakeoffs: 120, runwayLengths: [5600],
  });
});

test('the app may read the view and the tables, but not change them', async () => {
  await expect(db.execute(sql`refresh materialized view airport_congestion`)).rejects.toThrow();
  await expect(db.execute(sql`delete from flight_delays`)).rejects.toThrow();
  await expect(db.execute(sql`delete from runways`)).rejects.toThrow();
});
