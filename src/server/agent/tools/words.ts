import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { Congestion } from '@/server/modules/airports/public';

const text = messages.tools.names;

export const count = (value: number) => Math.round(value).toLocaleString('en-US');
export const roughCount = (value: number) => Math.round(Number(value.toPrecision(2))).toLocaleString('en-US');
export const percent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;
export const percentOrNone = (value: number | null) => (value === null ? text.none : percent(value));
export const labelOf = ({ city, code }: { city: string; code: string }) => `${city} (${code})`;
export const listOf = (items: string[], type: 'conjunction' | 'disjunction' = 'conjunction') => new Intl.ListFormat('en-US', { type }).format(items);
export const monthOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dayOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const limitOf = (airport: Congestion) => (airport.limit ? [fillText(messages.tools.runwayClosure, { airport: labelOf(airport), from: dayOf(airport.limit.from), until: dayOf(airport.limit.until) })] : []);

export const unclearNames = (unclear: { text: string; options: string[] }[]) => unclear.map(({ text: name, options }) => fillText(text.unclear, { name, options: listOf(options, 'disjunction') }));
export const missingNames = (notFound: string[]) => notFound.map((airport) => fillText(text.notFound, { airport }));
