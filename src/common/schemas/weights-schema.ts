import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { FACTS } from '../data/scoring-facts';

const { weights: text, weightsTotal } = messages.tools.setWeights.input;

const weight = z.number().min(0).max(100);

export const weightsSchema = z.object({ passengersPerGate: weight, growth: weight, seatsFilled: weight, lastYear: weight });

export type Weights = z.infer<typeof weightsSchema>;

const totalIsPossible = (chosen: Partial<Weights>) => {
  const given = FACTS.flatMap((fact) => chosen[fact] ?? []);
  const total = given.reduce((sum, value) => sum + value, 0);
  return given.length === FACTS.length ? Math.abs(total - 100) < 0.1 : total <= 100;
};

export const chosenWeightsSchema = z
  .object({
    passengersPerGate: weight.optional().describe(text.passengersPerGate), growth: weight.optional().describe(text.growth),
    seatsFilled: weight.optional().describe(text.seatsFilled), lastYear: weight.optional().describe(text.lastYear),
  })
  .refine(totalIsPossible, weightsTotal);
