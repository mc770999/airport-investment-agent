'use server';
import { z } from 'zod';
import { requireCronSecret } from '@/server/infra/cron-secret';
import { runAction } from '@/server/infra/run-action';
import { loadTraffic } from './service';
import { scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', z.void(), async () => scoringRules());

export const updateTraffic = runAction('updateTraffic', z.string().nullable(), async (authorization) => {
  requireCronSecret(authorization);
  return loadTraffic();
});
