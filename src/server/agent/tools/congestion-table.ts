import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { Congestion, CongestionAirport, CongestionVerdict, MeasureComparison, MeasureValue } from '@/common/types/congestion';
import type { TableResult } from '@/common/types/tool-result';
import { labelOf, listOf, monthOf } from './words';

const text = messages.tools.compareCongestion;

const valueText = (measure: MeasureComparison['measure'], value: MeasureValue) => {
  if (value.status !== 'measured') return text[value.status];
  return fillText(text.values[measure], { value: measure === 'takeoffsPerRunway' ? count(value.value) : decimal(value.value) });
};

const verdictText = (more: CongestionVerdict, { first, second }: Congestion) => {
  if (more === 'first') return labelOf(first);
  if (more === 'second') return labelOf(second);
  return more === 'same' ? text.same : text.unknown;
};

export function congestionTable(result: Congestion): TableResult {
  return {
    kind: 'table',
    title: text.title,
    summary: summaryAboveTable(result),
    rowLabel: text.rowLabel,
    columns: [
      { label: labelOf(result.first), numeric: true }, { label: labelOf(result.second), numeric: true }, { label: text.moreColumn, numeric: false },
    ],
    rows: result.measures.map((compared) => ({
      name: text.names[compared.measure],
      cells: [valueText(compared.measure, compared.first), valueText(compared.measure, compared.second), verdictText(compared.more, result)],
      reasons: whyThisRow(compared, result),
    })),
    notes: notesUnderTable(result),
  };
}

function whyThisRow({ measure, first, second, more }: MeasureComparison, result: Congestion) {
  const feet = count(result.minRunwayFeet);
  const reason = text.reasons[measure];
  const numbersOf = (airport: CongestionAirport, value: MeasureValue) => {
    const values = { airport: labelOf(airport), feet };
    if (value.status !== 'measured') return fillText(text.reasons[value.status], values);
    const template = value.per === 1 && 'onePer' in reason ? reason.onePer : reason.numbers;
    return fillText(template, { ...values, amount: count(value.amount), per: count(value.per) });
  };
  return [
    fillText(reason.meaning, { feet }), numbersOf(result.first, first), numbersOf(result.second, second),
    ...(more === 'same' ? [fillText(text.reasons.same, { percent: percent(result.sameBelowPercent) })] : []),
  ];
}

function conclusion({ first, second, measures }: Congestion) {
  const namesWith = (more: CongestionVerdict) => measures.filter((compared) => compared.more === more).map(({ measure }) => text.namesInText[measure]);
  const [firstWorse, secondWorse, same] = [namesWith('first'), namesWith('second'), namesWith('same')];
  const compared = firstWorse.length + secondWorse.length + same.length;
  const airports = { first: labelOf(first), second: labelOf(second) };
  const sameText = same.length > 0 ? [fillText(text.summary.alsoSame, { measures: listOf(same) })] : [];

  if (compared === 0) return [fillText(text.summary.nothing, airports)];
  if (firstWorse.length > 0 && secondWorse.length > 0) {
    const mixed = { ...airports, compared, firstCount: firstWorse.length, secondCount: secondWorse.length, firstMeasures: listOf(firstWorse), secondMeasures: listOf(secondWorse) };
    return [fillText(text.summary.mixed, mixed), ...sameText];
  }
  if (firstWorse.length === 0 && secondWorse.length === 0) {
    return [compared === 1 ? fillText(text.summary.oneSame, { ...airports, measures: listOf(same) }) : fillText(text.summary.allSame, { ...airports, compared })];
  }
  const [airport, worse] = firstWorse.length > 0 ? [airports.first, firstWorse] : [airports.second, secondWorse];
  const values = { airport, worse: worse.length, compared, measures: listOf(worse) };
  return [fillText(compared === 1 ? text.summary.onlyOne : text.summary.oneSide, values), ...sameText];
}

function summaryAboveTable(result: Congestion) {
  const notCompared = result.measures.filter(({ more }) => more === 'unknown').map(({ measure }) => text.namesInText[measure]);
  return [
    ...conclusion(result),
    ...(notCompared.length > 0 ? [fillText(text.summary.notCompared, { measures: listOf(notCompared) })] : []),
    ...[result.first, result.second].flatMap(lowCoverageWarning),
    fillText(text.summary.period, { from: monthOf(result.firstMonth), until: monthOf(result.newestMonth) }),
  ].join(' ');
}

function lowCoverageWarning(airport: CongestionAirport) {
  const { isCoverageLow, coveragePercent } = airport;
  if (!isCoverageLow || coveragePercent === undefined) return [];
  return [fillText(text.summary.lowCoverage, { airport: labelOf(airport), percent: percent(coveragePercent) })];
}

function coverageNotes(airport: CongestionAirport, monthsInPeriod: number) {
  const { coveragePercent, isCoverageLow, hasMissingMonths, monthsWithDelayData } = airport;
  const values = { airport: labelOf(airport), months: monthsWithDelayData, total: monthsInPeriod };
  if (monthsWithDelayData === 0) return [fillText(text.coverage.none, values)];
  const covered = coveragePercent === undefined
    ? fillText(text.coverage.unknown, values)
    : fillText(isCoverageLow ? text.coverage.low : text.coverage.share, { ...values, percent: percent(coveragePercent) });
  return [covered, ...(hasMissingMonths ? [fillText(text.coverage.months, values)] : [])];
}

function notesUnderTable({ first, second, monthsInPeriod, minRunwayFeet, sameBelowPercent, newestMonth }: Congestion): TableResult['notes'] {
  const { assumptions, limits, sources } = text;
  const until = monthOf(newestMonth);
  return [
    { title: text.coverageTitle, items: [first, second].flatMap((airport) => coverageNotes(airport, monthsInPeriod)) },
    {
      title: text.assumptionsTitle,
      items: [fillText(assumptions.runway, { feet: count(minRunwayFeet) }), fillText(assumptions.same, { percent: percent(sameBelowPercent) }), assumptions.quietTime, assumptions.noScore],
    },
    { title: text.limitsTitle, items: [limits.reportingAirlines, limits.weather, limits.crossingRunways, limits.size] },
    { title: text.sourcesTitle, items: [fillText(sources.delays, { until }), fillText(sources.flights, { until }), sources.runways] },
  ];
}
