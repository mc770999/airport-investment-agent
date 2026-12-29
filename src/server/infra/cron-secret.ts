import 'server-only';
import { ScheduleOnlyError } from '@/common/errors/errors';

export function requireCronSecret(authorization: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || authorization !== `Bearer ${secret}`) throw new ScheduleOnlyError();
}
