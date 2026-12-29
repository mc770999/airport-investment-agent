import { monthOf } from '@/common/lib/date-text';
import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { Congestion, CongestionAirport, CongestionMeasure, CongestionVerdict, MeasureComparison, MeasureValue } from '@/common/types/congestion';
import type { TableResult } from '@/common/types/tool-result';
import { congestionWeightsText, labelOf, listOf } from './words';

const text = messages.tools.compareCongestion;

const valueText = (measure: MeasureComparison['measure'], value: MeasureValue) => {
  if (value.status !== 'measured') return text[value.status];
  return fillText(text.values[measure], { value: measure === 'takeoffsPerRunway' ? count(value.value) : decimal(value.value) });
};

const scaleText = (measure: CongestionMeasure, value: number) => fillText(text.values[measure], { value: count(value) });

const weightsOf = (measures: MeasureComparison[], key: 'weight' | 'ourWeight') => congestionWeightsText(measures.map((compared) => [compared.measure, compared[key]]));

const scaleValues = ({ measure, weight, scale }: MeasureComparison) =>
  ({ name: text.weightNames[measure], weight: percent(weight), noPoints: scaleText(measure, scale.from), allPoints: scaleText(measure, scale.to) });

const sidesOf = ({ first, second, score, measures }: Congestion) => [
  { code: first.code, airport: labelOf(first), found: score.first, points: measures.map((compared) => compared.firstPoints), missing: measures.filter((compared) => compared.first.status !== 'measured') },
  { code: second.code, airport: labelOf(second), found: score.second, points: measures.map((compared) => compared.secondPoints), missing: measures.filter((compared) => compared.second.status !== 'measured') },
];

const noScoreText = ({ code, missing }: ReturnType<typeof sidesOf>[number]) =>
  fillText(text.score.noScore, { airport: code, measures: listOf(missing.map(({ measure }) => text.namesInText[measure])) });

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
    rows: [
      ...result.measures.map((compared) => ({
        name: text.names[compared.measure],
        cells: [valueText(compared.measure, compared.first), valueText(compared.measure, compared.second), verdictText(compared.more, result)],
        reasons: [...whyThisRow(compared, result), ...pointsOfRow(compared, result)],
      })),
      ...scoreRows(result),
    ],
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

function pointsOfRow(compared: MeasureComparison, { first, second }: Congestion) {
  const points = [[first.code, compared.firstPoints], [second.code, compared.secondPoints]] as const;
  const scored = points.flatMap(([code, found]) => (found === undefined ? [] : [`${code} ${decimal(found)}`]));
  return [
    fillText(text.score.scale, scaleValues(compared)),
    ...(scored.length > 0 ? [fillText(text.score.points, { points: listOf(scored), weight: decimal(compared.weight) })] : []),
  ];
}

function scoreRows(result: Congestion): TableResult['rows'] {
  const { score } = result;
  const sides = sidesOf(result);
  const verdict = (more: CongestionVerdict) => (more === 'same' ? text.score.equal : verdictText(more, result));
  const total = {
    name: text.score.row,
    cells: [...sides.map(({ found }) => (found ? String(found.score) : text.score.none)), verdict(score.more)],
    reasons: [
      ...sides.map((side) => (side.found
        ? fillText(text.score.sum, { airport: side.code, score: side.found.score, parts: side.points.flatMap((found) => (found === undefined ? [] : decimal(found))).join(' + ') })
        : noScoreText(side))),
      fillText(text.score.weights, { weights: weightsOf(result.measures, 'weight') }),
      fillText(text.score.close, { points: score.closeBelowPoints }),
      text.score.ownJudgment,
    ],
  };
  if (score.usesOurWeights) return [total];
  return [total, {
    name: text.score.ourRow,
    cells: [...sides.map(({ found }) => (found ? String(found.scoreWithOurWeights) : text.score.none)), verdict(score.moreWithOurWeights)],
    reasons: [fillText(text.score.ourWeights, { weights: weightsOf(result.measures, 'ourWeight') })],
  }];
}

function scoreSummary(result: Congestion) {
  const { score, measures } = result;
  const sides = sidesOf(result);
  const scored = sides.flatMap(({ code, found }) => (found ? [{ code, ...found }] : []));
  const withCodes = (key: 'score' | 'scoreWithOurWeights') => listOf(scored.map((side) => `${side.code} ${side[key]}`));
  const weightsUsed = score.chosenByAi ? text.score.chosenByAi : score.usesOurWeights ? undefined : text.score.yourWeights;
  const total = () => {
    if (score.more === 'unknown') return fillText(text.score.one, { scores: withCodes('score') });
    if (score.more === 'same') return fillText(text.score.about, { scores: withCodes('score') });
    return fillText(text.score.higher, { scores: withCodes('score'), airport: sides[score.more === 'first' ? 0 : 1].code });
  };
  return [
    ...(score.zeroWeightsReplaced ? [text.score.zeroWeights] : []),
    ...(weightsUsed ? [fillText(weightsUsed, { weights: weightsOf(measures, 'weight') })] : []),
    ...(score.usesOurWeights || scored.length === 0 ? [] : [fillText(text.score.withOurs, { scores: withCodes('scoreWithOurWeights') })]),
    ...sides.filter(({ found }) => !found).map(noScoreText),
    ...(scored.length > 0 ? [total()] : []),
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
    ...scoreSummary(result),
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

function notesUnderTable({ first, second, measures, score, monthsInPeriod, minRunwayFeet, sameBelowPercent, newestMonth }: Congestion): TableResult['notes'] {
  const { assumptions, limits, sources } = text;
  const until = monthOf(newestMonth);
  return [
    { title: text.coverageTitle, items: [first, second].flatMap((airport) => coverageNotes(airport, monthsInPeriod)) },
    {
      title: text.assumptionsTitle,
      items: [fillText(assumptions.runway, { feet: count(minRunwayFeet) }), fillText(assumptions.same, { percent: percent(sameBelowPercent) }), assumptions.quietTime],
    },
    {
      title: text.score.title,
      items: [
        ...measures.map((compared) => fillText(text.score.rule, scaleValues(compared))),
        text.score.ownJudgment,
        fillText(text.score.close, { points: score.closeBelowPoints }),
        ...(score.chosenByAi ? [text.score.suggestion] : []),
        ...(score.usesOurWeights ? [] : [fillText(text.score.ourWeights, { weights: weightsOf(measures, 'ourWeight') })]),
      ],
    },
    { title: text.limitsTitle, items: [limits.reportingAirlines, limits.weather, limits.crossingRunways, limits.size] },
    { title: text.sourcesTitle, items: [fillText(sources.delays, { until }), fillText(sources.flights, { until }), sources.runways] },
  ];
}
