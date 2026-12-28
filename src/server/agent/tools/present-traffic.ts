import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import type { lookUpTraffic } from '@/server/modules/airports/public';
import { count, labelOf, missingNames, monthOf, percentOrNone, unclearNames } from './words';

type Traffic = Awaited<ReturnType<typeof lookUpTraffic>>;
type Year = Traffic['airports'][number]['years'][number];

const text = messages.tools.lookUpTraffic;
const MONTHS_IN_YEAR = 12;

const monthNumber = (month: string) => Number(month.slice(5, 7));
const isFullYear = ({ firstMonth, lastMonth }: Year) => monthNumber(firstMonth) === 1 && monthNumber(lastMonth) === MONTHS_IN_YEAR;
const yearLabel = (year: Year) => (isFullYear(year) ? String(year.year) : fillText(text.partYear, { from: monthOf(year.firstMonth), until: monthOf(year.lastMonth) }));

export function presentTraffic({ airports, savedUntil, live, unclear, notFound }: Traffic): ToolResult {
  const { columns, notes } = text;
  const flying = airports.filter(({ years }) => years.length > 0);
  const summaries = flying.map((airport) => {
    const newest = airport.years[airport.years.length - 1];
    return fillText(text.summary, { airport: labelOf(airport), passengers: count(newest.passengers), period: yearLabel(newest) });
  });
  const empty = airports.filter(({ years }) => years.length === 0).map((airport) => fillText(text.noMonths, { airport: labelOf(airport) }));

  return {
    title: text.title,
    summary: [...summaries, ...empty, ...unclearNames(unclear), ...(airports.length + unclear.length === 0 ? missingNames(notFound) : [])].join(' '),
    rowLabel: text.rowLabel,
    columns: [columns.passengers, columns.international, columns.seats, columns.filled, columns.flights].map((label) => ({ label, numeric: true })),
    rows: flying.flatMap((airport) =>
      airport.years.map((year) => ({
        name: flying.length > 1 ? `${airport.code}: ${yearLabel(year)}` : yearLabel(year),
        cells: [count(year.passengers), count(year.internationalPassengers), count(year.seats), percentOrNone(year.filled), count(year.departures)],
        reasons: [
          fillText(text.reason, {
            passengers: count(year.passengers), international: count(year.internationalPassengers), seats: count(year.seats), filled: percentOrNone(year.filled), flights: count(year.departures), airport: labelOf(airport), period: yearLabel(year),
          }),
        ],
      })),
    ),
    notes: [{ title: messages.tools.notes, items: [...missingNames(notFound), notes.meaning, fillText(notes.live[live], { savedUntil: monthOf(savedUntil) }), notes.source] }],
  };
}
