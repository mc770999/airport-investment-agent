import { sql } from 'drizzle-orm';
import { expect, test, vi } from 'vitest';
import { db } from '@/server/db';
import { getDataPeriods } from '@/server/modules/airports/action';

vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));

const START = `
insert into flight_routes values ('BOS', 'LGA', '2021-01-01', false, 200, false, 30, 1, 2), ('BOS', 'LGA', '2022-09-01', false, 200, false, 30, 1, 2);
insert into flight_routes values ('BOS', 'JFK', '2025-09-01', false, 200, false, 30, 100, 200), ('BOS', 'JFK', '2026-08-01', false, 200, false, 30, 100, 200);
insert into flight_delays values ('BOS', 'JFK', '2026-08-01', 1, 0, 0, 10, 1, 1, 0);
refresh materialized view airport_annual_traffic;
refresh materialized view airport_congestion;
refresh materialized view route_monthly_passengers;
`;

test('the months of each dataset are the ones the answers use, and missing data is an error', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await getDataPeriods()).toEqual({ ok: false, code: 'AIRPORT_DATA_MISSING', canRetry: true });

  await db.execute(sql`reset role`);
  for (const statement of START.split(';').filter((text) => text.trim())) await db.execute(sql.raw(statement));

  expect(await getDataPeriods()).toEqual({
    ok: true,
    data: {
      expansion: { firstMonth: '2022-09-01', newestMonth: '2026-08-01' },
      routes: { firstMonth: '2025-09-01', newestMonth: '2026-08-01' },
      delays: { firstMonth: '2026-08-01', newestMonth: '2026-08-01' },
    },
  });
});
