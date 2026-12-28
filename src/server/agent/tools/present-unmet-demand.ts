import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type estimateUnmetDemand } from '@/server/modules/airports/public';
import { count, labelOf, limitOf, listOf, missingNames, monthOf, percent, percentOrNone, roughCount, unclearNames } from './words';

type Result = Awaited<ReturnType<typeof estimateUnmetDemand>>;
type Estimate = NonNullable<Result['estimate']>;

const text = messages.tools.estimateUnmetDemand;

const isNone = ({ high }: Estimate['turnedAway']) => high < airportSettings.unmetDemand.almostNoneBelow;
const rangeOf = (range: Estimate['turnedAway']) => (isNone(range) ? text.almostNone : fillText(text.range, { low: roughCount(range.low), high: roughCount(range.high) }));

function flightsOf({ low, high }: Estimate['extraFlights']) {
  if (high < 1.5) return text.oneFlight;
  return fillText(low < 0.5 ? text.fewFlights : text.flights, { low: count(low), high: count(high) });
}

function summaryOf(estimate: Estimate) {
  const { turnedAway, shares, extraFlights } = estimate;
  if (isNone(turnedAway)) return fillText(text.summaryNone, { airport: labelOf(estimate) });
  return fillText(text.summary, {
    airport: labelOf(estimate), range: rangeOf(turnedAway), lowShare: percentOrNone(shares.low), highShare: percentOrNone(shares.high), flights: flightsOf(extraFlights),
  });
}

function whyOf({ city, code, filled, routes, turnedAway, shownRoutesShare, routeCount, congestion, nearby, future }: Estimate) {
  const { why } = text;
  return [
    fillText(filled >= airportSettings.unmetDemand.manyFullFromPercent ? why.full : why.notFull, { airport: labelOf({ city, code }), filled: percent(filled), limit: percent(airportSettings.unmetDemand.manyFullFromPercent, 0) }),
    ...(isNone(turnedAway) ? [] : [routeCount === 1 ? why.oneRoute : fillText(why.routes, { shown: routes.length, routes: routeCount, share: percentOrNone(shownRoutesShare) })]),
    congestion
      ? fillText(why.congestion[congestion.level], { score: congestion.score, extraTaxi: congestion.extraTaxi.toFixed(1), late: percent(congestion.lateShare), airTraffic: congestion.airTrafficDelay.toFixed(1) })
      : why.noCongestion,
    ...(congestion ? limitOf(congestion) : []),
    ...(nearby.length > 0 ? [fillText(why.nearby, { airports: listOf(nearby.map((other) => fillText(why.nearbyAirport, { airport: labelOf(other), filled: percent(other.filled), low: percentOrNone(other.shares.low), high: percentOrNone(other.shares.high) }))) })] : []),
    ...(future && future.moreSeats > 0 ? [fillText(why.future, { year: future.year, passengers: count(future.passengers), seats: roughCount(future.moreSeats) })] : []),
  ];
}

export function presentUnmetDemand({ estimate, cannotEstimate, unclear, notFound }: Result): ToolResult {
  const { columns, assumptions, missing } = text;
  if (!estimate) {
    const reason = cannotEstimate ? [fillText(text.cannot[cannotEstimate.reason], { airport: labelOf(cannotEstimate), flights: airportSettings.unmetDemand.minMonthlyFlights })] : [];
    return { title: text.title, summary: [...reason, ...unclearNames(unclear), ...missingNames(notFound)].join(' '), columns: [], rows: [], notes: [] };
  }

  const { routes, dataUntil } = estimate;
  return {
    title: text.title,
    summary: summaryOf(estimate),
    rowLabel: text.rowLabel,
    columns: [columns.passengers, columns.filled, columns.turnedAway].map((label) => ({ label, numeric: true })),
    rows: routes.map((route) => ({
      name: labelOf(route),
      cells: [count(route.passengers), percent(route.filled), rangeOf(route.turnedAway)],
      reasons: [fillText(text.reason, { filled: percent(route.filled), range: rangeOf(route.turnedAway) })],
    })),
    notes: [
      { title: text.whyTitle, items: whyOf(estimate) },
      { title: text.missingTitle, items: [missing.measured, missing.price, missing.routes, missing.airlines] },
      {
        title: text.assumptionsTitle,
        items: [fillText(assumptions.swing, { low: percent(airportSettings.demandSwing.lowShare * 100, 0), high: percent(airportSettings.demandSwing.highShare * 100, 0) }), fillText(assumptions.flights, { flights: airportSettings.unmetDemand.minMonthlyFlights }), fillText(assumptions.fullest, { share: percent(airportSettings.unmetDemand.maxFilledShare * 100, 0) }), assumptions.perFlight, assumptions.passengers],
      },
      { title: messages.tools.notes, items: [fillText(text.source, { dataUntil: monthOf(dataUntil) })] },
    ],
  };
}
