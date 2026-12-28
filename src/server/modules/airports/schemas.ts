import { z } from 'zod';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import { airportSettings } from './config';
import { FACTS } from './constants';
import type { Fact, Weights } from './types';

const { weights, weightsTotal } = messages.tools.rankCandidates.input;
const weight = (fact: Fact) => z.number().min(0).max(100).optional().describe(fillText(weights[fact], { ours: airportSettings.score.weightsPercent[fact] }));

const totalIsPossible = (asked: Partial<Weights>) => {
  const given = FACTS.flatMap((fact) => asked[fact] ?? []);
  const total = given.reduce((sum, value) => sum + value, 0);
  return given.length === FACTS.length ? Math.abs(total - 100) < 0.1 : total <= 100;
};

export const rankCandidatesInput = z.object({
  weights: z
    .object({ passengersPerGate: weight('passengersPerGate'), growth: weight('growth'), seatsFilled: weight('seatsFilled'), lastYear: weight('lastYear') })
    .refine(totalIsPossible, weightsTotal)
    .optional()
    .describe(weights.all),
});

export type RankCandidatesInput = z.infer<typeof rankCandidatesInput>;
