'use server';
import { z } from 'zod';
import { chosenWeightsSchema, weightsSchema } from '@/common/schemas/weights-schema';
import { runAction } from '@/server/infra/run-action';
import * as service from './service';
import { chooseWeights, scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', z.void(), async () => scoringRules());

export const setWeights = runAction('setWeights', chosenWeightsSchema, async (chosen) => chooseWeights(chosen));

export const rankCandidates = runAction('rankCandidates', weightsSchema.optional(), async (weights) => service.rankCandidates(weights));
