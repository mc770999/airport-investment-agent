import { FACTS } from '@/common/data/scoring-facts';
import { percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { CongestionMeasure } from '@/common/types/congestion';
import type { Airport } from '@/common/types/ranking';
import type { Weights } from '@/common/types/weights';

export const labelOf = ({ city, code }: Pick<Airport, 'city' | 'code'>) => `${city} (${code})`;
export const listOf = (items: string[]) => new Intl.ListFormat('en-US').format(items);
export const monthOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const weightsText = (weights: Weights) => listOf(FACTS.map((fact) => `${messages.tools.facts[fact].name.toLowerCase()} ${percent(weights[fact])}`));

export const congestionWeightsText = (weights: [CongestionMeasure, number][]) =>
  listOf(weights.map(([measure, weight]) => `${messages.tools.compareCongestion.weightNames[measure]} ${percent(weight)}`));
