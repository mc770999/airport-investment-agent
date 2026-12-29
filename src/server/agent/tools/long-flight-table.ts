import { monthOf } from '@/common/lib/date-text';
import { fillText } from '@/common/lib/fill-text';
import { count, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { LongFlightCount, LongFlights } from '@/common/types/long-flight';
import type { TableResult } from '@/common/types/tool-result';
import { labelOf } from './words';

const text = messages.tools.longFlightShare;
const SMALLEST_SHOWN_PERCENT = 0.1;

const percentText = (value: number) => (value > 0 && value < SMALLEST_SHOWN_PERCENT ? text.tiny : percent(value));
const shareText = ({ percent: value }: LongFlightCount) => (value === undefined ? text.noFlights : percentText(value));
const numbersOf = ({ flights, total, long }: LongFlightCount) => ({ flights: text.typesInText[flights], total: count(total), long: count(long) });

export function longFlightTable(result: LongFlights): TableResult {
  return {
    kind: 'table',
    title: text.title,
    summary: summaryAboveTable(result),
    rowLabel: text.rowLabel,
    columns: [text.columns.flights, text.columns.long, text.columns.percent].map((label) => ({ label, numeric: true })),
    rows: result.counts.map((counted) => ({
      name: text.types[counted.flights],
      tag: counted.flights === result.rules.flights ? { label: text.tags.answer, tone: 'good' as const } : { label: text.tags.compare, tone: 'weak' as const },
      cells: [count(counted.total), count(counted.long), shareText(counted)],
      reasons: [],
    })),
    notes: notesUnderTable(result),
  };
}

function summaryAboveTable({ airport, rules, ourRules, usesOurRules, answer, ourAnswer, firstMonth, newestMonth }: LongFlights) {
  const values = { ...numbersOf(answer), airport: labelOf(airport), miles: count(rules.minMiles) };
  const ours = { flights: text.typesInText[ourRules.flights], miles: count(ourRules.minMiles) };
  return [
    answer.percent === undefined ? fillText(text.summary.none, values) : fillText(text.summary.share, { ...values, percent: percentText(answer.percent) }),
    fillText(text.summary.period, { from: monthOf(firstMonth), until: monthOf(newestMonth) }),
    ...(usesOurRules ? [] : [ourAnswer.percent === undefined ? fillText(text.summary.yourRulesNone, ours) : fillText(text.summary.yourRules, { ...ours, percent: percentText(ourAnswer.percent) })]),
  ].join(' ');
}

function notesUnderTable({ rules, ourRules, milesPerHour, newestMonth, answer, otherLimit, destinations, withoutSeatsFlights, unknownDistanceFlights }: LongFlights): TableResult['notes'] {
  const { assumptions } = text;
  const flights = text.typesInText[rules.flights];
  const largest = destinations.length > 0
    ? destinations.map(({ code, city, miles, flights: flown }) => fillText(text.destination, { place: city ? labelOf({ city, code }) : code, miles: count(miles), flights: count(flown) }))
    : [fillText(text.noDestinations, { flights, miles: count(rules.minMiles) })];
  const { minMiles, count: counted } = otherLimit;
  const atOtherLimit = counted.percent === undefined
    ? fillText(text.otherLimitNone, { miles: count(minMiles), flights })
    : fillText(text.otherLimit, { ...numbersOf(counted), miles: count(minMiles), percent: percentText(counted.percent) });

  return [
    ...(answer.total > 0 ? [{ title: text.destinationsTitle, items: largest }] : []),
    ...(minMiles === rules.minMiles ? [] : [{ title: text.otherLimitTitle, items: [atOtherLimit] }]),
    {
      title: text.assumptionsTitle,
      items: [
        fillText(assumptions.noStandard, { miles: count(ourRules.minMiles) }), fillText(assumptions.hours, { speed: count(milesPerHour) }),
        fillText(assumptions.withoutSeats, { count: count(withoutSeatsFlights) }), ...(rules.flights === 'cargo' ? [] : [assumptions.fewSeats]),
        ...(unknownDistanceFlights > 0 ? [fillText(assumptions.unknownDistance, { count: count(unknownDistanceFlights) })] : []),
      ],
    },
    { title: text.sourcesTitle, items: [fillText(text.source, { until: monthOf(newestMonth) })] },
  ];
}
