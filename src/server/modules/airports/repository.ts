import 'server-only';
import { gt, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { airportTraffic } from './tables';
import type { TrafficMonth } from './types';

export const findTraffic = (years: number): Promise<TrafficMonth[]> =>
  db.select().from(airportTraffic).where(gt(airportTraffic.month, sql`(select max(month) from airport_traffic) - make_interval(years => ${years}::int)`));
