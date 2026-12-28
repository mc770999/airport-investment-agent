'use server';
import { runAction } from '@/server/infra/run-action';
import { rankCandidatesSchema, regionsSchema, scoringRulesSchema, setWeightsSchema } from './schemas';
import * as service from './service';
import { chooseWeights, scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', scoringRulesSchema, async () => scoringRules());

export const getRegions = runAction('getRegions', regionsSchema, service.listRegions);

export const setWeights = runAction('setWeights', setWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankCandidates = runAction('rankCandidates', rankCandidatesSchema, service.rankCandidates);
