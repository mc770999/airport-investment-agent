'use server';
import { requireCronSecret } from '@/server/infra/cron-secret';
import { runAction } from '@/server/infra/run-action';
import { compareCongestionSchema, dataPeriodsActionSchema, methodSettingsActionSchema, longFlightSettingsActionSchema, calculateLongFlightShareSchema, rankExpansionCandidatesSchema, regionsSchema, scoringRulesSchema, setCongestionWeightsSchema, setLongFlightRulesSchema, setVeryFullLimitSchema, setWeightsSchema, estimateUnmetDemandSchema, updateTrafficSchema, veryFullSettingsActionSchema } from './schemas';
import * as service from './service';
import { chooseCongestionWeights, chooseWeights, buildLongFlightSettings, buildMethodSettings, listScoringRules, buildVeryFullSettings } from './utils';

export const getScoringRules = runAction('getScoringRules', scoringRulesSchema, async () => listScoringRules());

export const getMethodSettings = runAction('getMethodSettings', methodSettingsActionSchema, async () => buildMethodSettings());

export const getDataPeriods = runAction('getDataPeriods', dataPeriodsActionSchema, service.getDataPeriods);

export const getRegions = runAction('getRegions', regionsSchema, service.listRegions);

export const setWeights = runAction('setWeights', setWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankExpansionCandidates = runAction('rankExpansionCandidates', rankExpansionCandidatesSchema, service.rankExpansionCandidates);

export const updateTraffic = runAction('updateTraffic', updateTrafficSchema, async (authorization) => {
  requireCronSecret(authorization);
  return service.updateTraffic();
});

export const getLongFlightSettings = runAction('getLongFlightSettings', longFlightSettingsActionSchema, async () => buildLongFlightSettings());

export const setLongFlightRules = runAction('setLongFlightRules', setLongFlightRulesSchema, async (input) => service.chooseLongFlightRules(input));

export const calculateLongFlightShare = runAction('calculateLongFlightShare', calculateLongFlightShareSchema, service.calculateLongFlightShare);

export const setCongestionWeights = runAction('setCongestionWeights', setCongestionWeightsSchema, async (chosen) => chooseCongestionWeights(chosen));

export const compareCongestion = runAction('compareCongestion', compareCongestionSchema, service.compareCongestion);

export const getVeryFullSettings = runAction('getVeryFullSettings', veryFullSettingsActionSchema, async () => buildVeryFullSettings());

export const setVeryFullLimit = runAction('setVeryFullLimit', setVeryFullLimitSchema, async (input) => service.chooseVeryFullLimit(input));

export const estimateUnmetDemand = runAction('estimateUnmetDemand', estimateUnmetDemandSchema, service.estimateUnmetDemand);
