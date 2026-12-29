'use server';
import { runAction } from '@/server/infra/run-action';
import { compareCongestionSchema, longFlightSettingsActionSchema, longFlightShareSchema, rankCandidatesSchema, regionsSchema, scoringRulesSchema, setLongFlightRulesSchema, setWeightsSchema } from './schemas';
import * as service from './service';
import { chooseWeights, longFlightSettings, scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', scoringRulesSchema, async () => scoringRules());

export const getRegions = runAction('getRegions', regionsSchema, service.listRegions);

export const setWeights = runAction('setWeights', setWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankCandidates = runAction('rankCandidates', rankCandidatesSchema, service.rankCandidates);

export const getLongFlightSettings = runAction('getLongFlightSettings', longFlightSettingsActionSchema, async () => longFlightSettings());

export const setLongFlightRules = runAction('setLongFlightRules', setLongFlightRulesSchema, async (input) => service.chooseLongFlightRules(input));

export const longFlightShare = runAction('longFlightShare', longFlightShareSchema, service.longFlightShare);

export const compareCongestion = runAction('compareCongestion', compareCongestionSchema, service.compareCongestion);
