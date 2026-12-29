import { sql } from 'drizzle-orm';
import { expect, test } from 'vitest';
import { airportSettings } from '@/server/modules/airports/config';
import { airportAnnualTraffic } from '@/server/modules/airports/tables';
import { createTestDatabase } from '../../../database';

const db = await createTestDatabase(`
  insert into flight_routes
  select 'BOS', destination, month, cargo, 100, destination = 'VIE', 1, case when cargo then 0 when month = '2025-10-01' then 200 else 100 end + (extract(year from month) - 2022)::int, case when cargo then 999 else 250 end
  from generate_series('2022-08-01'::date, '2026-08-01', interval '1 month') month, (values ('JFK', false), ('VIE', false), ('JFK', true)) kind (destination, cargo);
  insert into flight_routes select 'PWM', 'JFK', month, false, 100, false, 1, 10, 20 from generate_series('2026-07-01'::date, '2026-08-01', interval '1 month') month;
  refresh materialized view airport_annual_traffic;
`);
const rows = await db.select().from(airportAnnualTraffic).orderBy(airportAnnualTraffic.airportCode);

test('each airport gets four 12-month years without cargo planes', () => {
  expect(rows[0]).toEqual({
    airportCode: 'BOS', months: 48, firstMonth: '2022-09-01', newestMonth: '2026-08-01', passengersByYear: [2416, 2440, 2464, 2688], seatsByYear: [6000, 6000, 6000, 6000],
    internationalPassengers: 1344, busiestMonth: '2025-10-01', busiestMonthPassengers: 406, busiestMonthSeats: 500,
  });
});

test('an airport with missing months can be recognised', () => {
  expect(rows[1]).toMatchObject({ airportCode: 'PWM', months: 2, passengersByYear: [20] });
});

test('the view holds as many years as the score compares', () => {
  const { comparedYears } = airportSettings.traffic;
  expect(rows[0].passengersByYear).toHaveLength(comparedYears);
  expect(rows[0].seatsByYear).toHaveLength(comparedYears);
  expect(rows[0].months).toBe(comparedYears * 12);
});

test('the app may read the view and the table, but not change them', async () => {
  await expect(db.execute(sql`refresh materialized view airport_annual_traffic`)).rejects.toThrow();
  await expect(db.execute(sql`delete from flight_routes`)).rejects.toThrow();
});
