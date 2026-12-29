import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent, roughCount } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/types/tool-result';
import type { DelayClue, EstimatedRoute, UnmetDemand } from '@/common/types/unmet-demand';
import { labelOf, monthOf } from './words';

const text = messages.tools.unmetDemand;

const placeOf = ({ code, city }: { code: string; city?: string }) => (city ? labelOf({ city, code }) : code);
const passengerRange = ({ low, high }: { low: number; high: number }) => fillText(text.range, { low: roughCount(low), high: roughCount(high) });
const shareRange = ({ low, high }: { low: number; high: number }) => fillText(text.range, { low: percent(low), high: percent(high) });
const dayOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function unmetDemandTable(result: UnmetDemand): TableResult {
  return {
    kind: 'table',
    title: text.title,
    summary: summaryAboveTable(result),
    rowLabel: text.rowLabel,
    columns: [{ label: labelOf(result.airport), numeric: true }, { label: text.compareColumn, numeric: true }],
    rows: rowsOf(result),
    notes: notesUnderTable(result),
  };
}

function rowsOf({ passengers, seats, seatsFilled, fullestMonth, veryFull, estimate, comparison, rules }: UnmetDemand): TableResult['rows'] {
  const real = { label: text.tags.real, tone: 'good' as const };
  const estimated = { label: text.tags.estimate, tone: 'weak' as const };
  return [
    { name: text.rows.seatsFilled, tag: real, cells: [percent(seatsFilled), text.none], reasons: [fillText(text.reasons.seatsFilled, { passengers: count(passengers), seats: count(seats) })] },
    { name: text.rows.fullestMonth, tag: real, cells: [fillText(text.fullestMonth, { percent: percent(fullestMonth.seatsFilled), month: monthOf(fullestMonth.month) }), text.none], reasons: [] },
    {
      name: fillText(text.rows.veryFull, { limit: percent(veryFull.percent) }), tag: real,
      cells: [percent(veryFull.share), veryFull.usesOurs ? text.none : fillText(text.withOurLimit, { limit: percent(veryFull.ourPercent), percent: percent(veryFull.ourShare) })],
      reasons: [fillText(text.reasons.veryFull, { limit: percent(veryFull.percent), ours: percent(veryFull.ourPercent) })],
    },
    { name: text.rows.estimate, tag: estimated, cells: [passengerRange(estimate.passengers), text.none], reasons: [fillText(text.reasons.estimate, spreadsOf(rules)), text.reasons.upperLimit] },
    {
      name: text.rows.share, tag: estimated,
      cells: [shareRange(estimate.share), comparison.share ? fillText(text.typical, { range: shareRange(comparison.share) }) : text.none],
      reasons: comparison.share ? [fillText(text.reasons.typical, { count: comparison.airports, passengers: count(rules.largeAirportPassengers), percent: percent(rules.sameBelowPercent) })] : [],
    },
  ];
}

const spreadsOf = ({ lowSpreadPercent, highSpreadPercent, maxFilledPercent }: UnmetDemand['rules']) =>
  ({ low: percent(lowSpreadPercent), high: percent(highSpreadPercent), cap: percent(maxFilledPercent) });

function summaryAboveTable({ airport, firstMonth, newestMonth, months, monthsInPeriod, seatsFilled, veryFull, estimate, comparison }: UnmetDemand) {
  const values = { airport: labelOf(airport), filled: percent(seatsFilled), share: percent(veryFull.share), limit: percent(veryFull.percent) };
  return [
    fillText(text.summary.real, values),
    fillText(text.summary.estimate, { passengers: passengerRange(estimate.passengers), share: shareRange(estimate.share) }),
    ...(comparison.share && comparison.comparedTo ? [fillText(text.summary[comparison.comparedTo], { range: shareRange(comparison.share) })] : [text.summary.noComparison]),
    fillText(text.summary.period, { from: monthOf(firstMonth), until: monthOf(newestMonth) }),
    ...(months < monthsInPeriod ? [fillText(text.summary.fewMonths, { months, total: monthsInPeriod })] : []),
    ...(veryFull.usesOurs ? [] : [fillText(text.summary.yourLimit, { limit: percent(veryFull.ourPercent), share: percent(veryFull.ourShare) })]),
    text.summary.clues,
  ].join(' ');
}

const routeText = (route: EstimatedRoute, limit: number) =>
  fillText(route.isMostlyFull ? text.routes.mostlyFull : text.routes.notMostlyFull, {
    place: placeOf(route), filled: percent(route.seatsFilled), limit: percent(limit), full: route.fullMonths, months: route.months, range: passengerRange(route.turnedAway),
  });

const delayText = ({ measure, value, median, comparedTo }: DelayClue) => {
  const name = text.delays.names[measure];
  if (value.status !== 'measured' || median === undefined || !comparedTo) return fillText(text.delays.notMeasured, { name });
  const inUnits = (figure: number) => fillText(text.delays.values[measure], { value: decimal(figure) });
  return fillText(text.delays[comparedTo], { name, value: inUnits(value.value), median: inUnits(median) });
};

function delayItems({ delays }: UnmetDemand) {
  if (!delays) return [text.delays.none];
  const coverage = delays.coveragePercent === undefined ? [] : [fillText(delays.isCoverageLow ? text.delays.lowCoverage : text.delays.coverage, { percent: percent(delays.coveragePercent) })];
  return [...delays.measures.map(delayText), ...coverage, fillText(text.delays.period, { from: monthOf(delays.firstMonth), until: monthOf(delays.newestMonth) })];
}

function nearbyItems({ nearby, rules }: UnmetDemand) {
  const values = { miles: count(rules.nearbyMiles), passengers: count(rules.nearbyPassengers) };
  if (!nearby) return [text.nearby.noLocation];
  if (nearby.length === 0) return [fillText(text.nearby.none, values)];
  return nearby.map((airport) => fillText(text.nearby.airport, {
    place: labelOf(airport), miles: count(airport.miles), passengers: count(airport.passengers), filled: percent(airport.seatsFilled),
  }));
}

function notesUnderTable(result: UnmetDemand): TableResult['notes'] {
  const { rules, veryFull, fullestRoutes, topRoutes, closure, newestMonth } = result;
  const { assumptions, limits, sources } = text;
  const large = { passengers: count(rules.largeRoutePassengers) };
  return [
    {
      title: text.fullestTitle,
      items: fullestRoutes.length > 0
        ? fullestRoutes.map((route) => fillText(text.fullestRoute, { place: placeOf(route), filled: percent(route.seatsFilled), passengers: count(route.passengers) }))
        : [fillText(text.noLargeRoutes, large)],
    },
    { title: text.routes.title, items: topRoutes.length > 0 ? topRoutes.map((route) => routeText(route, veryFull.percent)) : [text.routes.none] },
    { title: text.delays.title, items: delayItems(result) },
    ...(closure ? [{ title: text.closure.title, items: [fillText(text.closure.item, { from: dayOf(closure.from), until: dayOf(closure.until) })] }] : []),
    { title: text.nearby.title, items: nearbyItems(result) },
    {
      title: text.assumptionsTitle,
      items: [
        fillText(assumptions.flights, { flights: rules.minMonthlyFlights }), fillText(assumptions.spread, spreadsOf(rules)),
        fillText(assumptions.veryFull, { limit: percent(veryFull.ourPercent) }), fillText(assumptions.nearby, { miles: count(rules.nearbyMiles) }), assumptions.clues,
      ],
    },
    { title: text.limitsTitle, items: [limits.upperLimit, limits.unchecked, limits.spread, limits.missing, limits.clues] },
    {
      title: text.sourcesTitle,
      items: [
        fillText(sources.flights, { until: monthOf(newestMonth) }), ...(result.delays ? [fillText(sources.delays, { until: monthOf(result.delays.newestMonth) })] : []),
        ...(closure ? closure.sources.map((url) => fillText(sources.closure, { url })) : []),
      ],
    },
  ];
}
