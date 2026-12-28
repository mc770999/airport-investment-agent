'use server';
import { z } from 'zod';
import { runAction } from '@/server/infra/run-action';
import { scoringRules } from './utils';

export const getScoringRules = runAction('getScoringRules', z.void(), async () => scoringRules());
