import { and, eq, sql } from 'drizzle-orm';
import { expect, test } from 'vitest';
import { routeMonthlyPassengers } from '@/server/modules/airports/tables';
import { createTestDatabase } from '../../database';
import { UNMET_DEMAND } from '../../unmet-demand-routes';

const db = await createTestDatabase(UNMET_DEMAND);
const routeTo = (destination: string) => db.select().from(routeMonthlyPassengers).where(and(eq(routeMonthlyPassengers.airportCode, 'SFO'), eq(routeMonthlyPassengers.destinationCode, destination))).orderBy(routeMonthlyPassengers.month);

test('the view has one row for each route and month, with its flights', async () => {
  const rows = await routeTo('EWR');
  expect(rows).toHaveLength(12);
  expect(rows[0]).toEqual({ airportCode: 'SFO', destinationCode: 'EWR', month: '2025-09-01', flights: 100, passengers: 9_000, seats: 10_000 });
  expect(await routeTo('RNO')).toMatchObject([{ flights: 19 }]);
});

test.each([['ANC', 'cargo'], ['PDX', 'without seats'], ['BOS', 'older than 12 months']])('%s is left out: %s', async (destination) => {
  expect(await routeTo(destination)).toEqual([]);
});

test('the app may read the view, and only the loader may refresh it', async () => {
  await expect(db.execute(sql`refresh materialized view route_monthly_passengers`)).rejects.toThrow();
  await db.execute(sql`reset role`);
  await db.execute(sql`set role airport_loader`);
  await db.execute(sql`insert into flight_routes values ('SFO', 'BUR', '2026-08-01', false, 300, false, 30, 70, 100)`);
  await db.execute(sql`refresh materialized view route_monthly_passengers`);
  expect(await routeTo('BUR')).toMatchObject([{ passengers: 70 }]);
});
