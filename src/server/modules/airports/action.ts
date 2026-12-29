'use server';
import { requireCronSecret } from '@/server/infra/cron-secret';
import { runAction } from '@/server/infra/run-action';
import { compareCongestionSchema, dataPeriodsActionSchema, methodSettingsActionSchema, longFlightSettingsActionSchema, longFlightShareSchema, rankCandidatesSchema, regionsSchema, scoringRulesSchema, setCongestionWeightsSchema, setLongFlightRulesSchema, setVeryFullLimitSchema, setWeightsSchema, unmetDemandActionSchema, updateTrafficSchema, veryFullSettingsActionSchema } from './schemas';
import * as service from './service';
import { chooseCongestionWeights, chooseWeights, longFlightSettings, methodSettings, scoringRules, veryFullSettings } from './utils';

export const getScoringRules = runAction('getScoringRules', scoringRulesSchema, async () => scoringRules());

export const getMethodSettings = runAction('getMethodSettings', methodSettingsActionSchema, async () => methodSettings());

export const getDataPeriods = runAction('getDataPeriods', dataPeriodsActionSchema, service.dataPeriods);

export const getRegions = runAction('getRegions', regionsSchema, service.listRegions);

export const setWeights = runAction('setWeights', setWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankCandidates = runAction('rankCandidates', rankCandidatesSchema, service.rankCandidates);

export const updateTraffic = runAction('updateTraffic', updateTrafficSchema, async (authorization) => {
  requireCronSecret(authorization);
  return service.updateTraffic();
});

export const getLongFlightSettings = runAction('getLongFlightSettings', longFlightSettingsActionSchema, async () => longFlightSettings());

export const setLongFlightRules = runAction('setLongFlightRules', setLongFlightRulesSchema, async (input) => service.chooseLongFlightRules(input));

export const longFlightShare = runAction('longFlightShare', longFlightShareSchema, service.longFlightShare);

export const setCongestionWeights = runAction('setCongestionWeights', setCongestionWeightsSchema, async (chosen) => chooseCongestionWeights(chosen));

export const compareCongestion = runAction('compareCongestion', compareCongestionSchema, service.compareCongestion);

export const getVeryFullSettings = runAction('getVeryFullSettings', veryFullSettingsActionSchema, async () => veryFullSettings());

export const setVeryFullLimit = runAction('setVeryFullLimit', setVeryFullLimitSchema, async (input) => service.chooseVeryFullLimit(input));

export const unmetDemand = runAction('unmetDemand', unmetDemandActionSchema, service.unmetDemand);
