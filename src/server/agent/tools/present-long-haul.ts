import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import type { longHaulShare, LongHaulShares } from '@/server/modules/airports/public';
import { count, labelOf, missingNames, monthOf, percentOrNone, unclearNames } from './words';

type LongHaul = Awaited<ReturnType<typeof longHaulShare>>;

const text = messages.tools.longHaulShare;
const KINDS = ['all', 'passenger', 'cargo'] as const;

const shareOf = ({ share }: LongHaulShares) => percentOrNone(share);

export function presentLongHaul({ airports, miles, otherMiles, dataUntil, unclear, notFound }: LongHaul): ToolResult {
  const { columns, notes } = text;
  const summaries = airports.map((airport) =>
    fillText(airport.cargo.flights === 0 ? text.summaryNoCargo : airport.passenger.flights === 0 ? text.summaryNoPassenger : text.summary, { airport: labelOf(airport), miles: count(miles), all: shareOf(airport.all), passenger: shareOf(airport.passenger), cargo: shareOf(airport.cargo) }),
  );

  return {
    title: text.title,
    summary: [...summaries, ...unclearNames(unclear), ...(summaries.length + unclear.length === 0 ? missingNames(notFound) : [])].join(' '),
    rowLabel: text.rowLabel,
    columns: [
      { label: columns.flights, numeric: true }, { label: columns.longHaul, numeric: true }, { label: columns.share, numeric: true },
      { label: fillText(columns.other, { miles: count(otherMiles.shorter) }), numeric: true }, { label: fillText(columns.other, { miles: count(otherMiles.longer) }), numeric: true },
    ],
    rows: airports.flatMap((airport) =>
      KINDS.map((kind) => {
        const { flights, longHaul, share, shareIfShorter, shareIfLonger } = airport[kind];
        const figures = { flights: count(flights), longHaul: count(longHaul), share: percentOrNone(share), shorter: percentOrNone(shareIfShorter), longer: percentOrNone(shareIfLonger) };
        return {
          name: airports.length > 1 ? `${airport.code}: ${text.kinds[kind]}` : text.kinds[kind],
          cells: [figures.flights, figures.longHaul, figures.share, figures.shorter, figures.longer],
          reasons: [flights > 0 ? fillText(text.reason, { ...figures, shorterMiles: count(otherMiles.shorter), longerMiles: count(otherMiles.longer) }) : text.noFlights],
        };
      }),
    ),
    notes: [
      ...airports.filter(({ routes }) => routes.length > 0).map((airport) => ({
        title: fillText(text.routesTitle, { airport: labelOf(airport) }),
        items: airport.routes.map((route) => fillText(text.route, { place: labelOf(route), kind: text.routeKinds[route.cargoOnly ? 'cargo' : 'passenger'], flights: count(route.flights), miles: count(route.miles) })),
      })),
      { title: messages.tools.notes, items: [...missingNames(notFound), fillText(notes.meaning, { miles: count(miles) }), notes.stops, notes.excluded, fillText(notes.source, { dataUntil: monthOf(dataUntil) })] },
    ],
  };
}
