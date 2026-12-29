import { and, eq, sql } from 'drizzle-orm';
import { expect, test } from 'vitest';
import { routeAnnualTotals } from '@/server/modules/airports/tables';
import { createTestDatabase } from '../../database';
import { ANCHORAGE } from '../../long-flight-routes';

const db = await createTestDatabase(ANCHORAGE);
const routeTo = (destination: string) =>
  db.select().from(routeAnnualTotals).where(and(eq(routeAnnualTotals.airportCode, 'ANC'), eq(routeAnnualTotals.destinationCode, destination))).orderBy(routeAnnualTotals.flightType);

test('each route has one row per flight type, with the longest of its distances', async () => {
  expect(await routeTo('SEA')).toEqual([
    { airportCode: 'ANC', destinationCode: 'SEA', flightType: 'cargo', miles: 1448, flights: 12_921, passengers: 0, firstMonth: '2026-08-01', newestMonth: '2026-08-01' },
    { airportCode: 'ANC', destinationCode: 'SEA', flightType: 'passenger', miles: 1449, flights: 34_353, passengers: 0, firstMonth: '2025-09-01', newestMonth: '2026-08-01' },
    { airportCode: 'ANC', destinationCode: 'SEA', flightType: 'without_seats', miles: 1448, flights: 11, passengers: 0, firstMonth: '2026-07-01', newestMonth: '2026-07-01' },
  ]);
});

test('only the 12 newest months are in the view', async () => {
  expect(await routeTo('FRA')).toMatchObject([{ flights: 244 }]);
});

test('the app may read the view, and only the loader may refresh it', async () => {
  await expect(db.execute(sql`refresh materialized view route_annual_totals`)).rejects.toThrow();
  await db.execute(sql`reset role`);
  await db.execute(sql`set role airport_loader`);
  await db.execute(sql`insert into flight_routes values ('ANC', 'DEN', '2026-08-01', false, 2405, false, 7, 0, 700)`);
  await db.execute(sql`refresh materialized view route_annual_totals`);
  expect(await routeTo('DEN')).toMatchObject([{ flightType: 'passenger', flights: 7 }]);
});
