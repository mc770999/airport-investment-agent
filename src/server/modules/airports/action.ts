'use server';
import { requireCronSecret } from '@/server/infra/cron-secret';
import { runAction } from '@/server/infra/run-action';
import { rankCandidatesSchema, scoringRulesSchema, setWeightsSchema, updateTrafficSchema } from './schemas';
import * as service from './service';
import { chooseWeights, scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', scoringRulesSchema, async () => scoringRules());

export const setWeights = runAction('setWeights', setWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankCandidates = runAction('rankCandidates', rankCandidatesSchema, service.rankCandidates);

export const updateTraffic = runAction('updateTraffic', updateTrafficSchema, async (authorization) => {
  requireCronSecret(authorization);
  return service.updateTraffic();
});
