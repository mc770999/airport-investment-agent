import { FACTS } from '@/common/data/scoring-facts';
import { percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { Weights } from '@/common/schemas/weights-schema';

export const labelOf = ({ city, code }: { city: string; code: string }) => `${city} (${code})`;
export const listOf = (items: string[]) => new Intl.ListFormat('en-US').format(items);
export const monthOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const weightsText = (weights: Weights) => listOf(FACTS.map((fact) => `${messages.tools.facts[fact].name.toLowerCase()} ${percent(weights[fact])}`));
