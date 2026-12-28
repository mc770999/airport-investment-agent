import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import type { findAirports } from '@/server/modules/airports/public';

const text = messages.tools.findAirports;

function summaryOf({ airports, total, searchedFor }: Awaited<ReturnType<typeof findAirports>>) {
  if (total === 0) return fillText(text.summary.none, { place: searchedFor });
  if (total === 1) return fillText(text.summary.one, { place: searchedFor });
  return fillText(total > airports.length ? text.summary.first : text.summary.all, { place: searchedFor, total, shown: airports.length });
}

export const presentAirports = (found: Awaited<ReturnType<typeof findAirports>>): ToolResult => ({
  title: text.title,
  summary: summaryOf(found),
  columns: [{ label: text.columns.city, numeric: false }, { label: text.columns.cityArea, numeric: false }],
  rows: found.airports.map(({ name, code, city, cityArea }) => ({ name: `${name} (${code})`, cells: [city, cityArea], reasons: [city] })),
  notes: [{ title: messages.tools.notes, items: [text.notes.included, text.notes.traffic, text.notes.source] }],
});
