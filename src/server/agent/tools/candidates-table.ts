import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type Candidate, FACTS, figureText, MEASURED_FACTS, type rankCandidates, scoringRules, type Weights } from '@/server/modules/airports/public';
import { labelOf, listOf, monthOf } from './words';

type Ranking = Awaited<ReturnType<typeof rankCandidates>>;
type Column = { label: string; cell: (candidate: Candidate) => string };

const NAMED_AFTER_LEADERS = 2;
const { facts, rankCandidates: text } = messages.tools;

const estimate = (label: string) => fillText(text.columns.estimate, { label });
const withScore = (airport: Candidate) => `${labelOf(airport)} ${airport.score}`;
const weightsText = (weights: Weights) => listOf(FACTS.map((fact) => `${facts[fact].name.toLowerCase()} ${percent(weights[fact])}`));

export function candidatesTable(ranking: Ranking): TableResult {
  const columns = tableColumns(ranking);
  return {
    kind: 'table',
    title: text.title,
    summary: summaryAboveTable(ranking),
    columns: columns.map(({ label }) => ({ label, numeric: true })),
    rows: ranking.candidates.map((candidate) => ({ name: labelOf(candidate), cells: columns.map(({ cell }) => cell(candidate)), reasons: whyThisScore(candidate, ranking) })),
    notes: notesUnderTable(ranking),
  };
}

function summaryAboveTable({ region, candidates, leaders, weights, usesOurWeights, bestWithOurWeights }: Ranking) {
  if (!bestWithOurWeights) return text.summary.none;
  const next = candidates.slice(leaders.length, leaders.length + NAMED_AFTER_LEADERS);
  return [
    fillText(leaders.length > 1 ? text.summary.equal : text.summary.first, { airports: listOf(leaders.map(withScore)), total: candidates.length, region }),
    ...(next.length > 0 ? [fillText(text.summary.next, { airports: listOf(next.map(withScore)) })] : []),
    ...(usesOurWeights ? [] : [fillText(text.summary.yourWeights, { weights: weightsText(weights), airport: labelOf(bestWithOurWeights), score: bestWithOurWeights.scoreWithOurWeights })]),
  ].join(' ');
}

const tableColumns = ({ usesOurWeights }: Ranking): Column[] => [
  { label: text.columns.passengers, cell: ({ traffic }) => count(traffic.thisYear.passengers) },
  ...MEASURED_FACTS.map((fact): Column => ({ label: facts[fact].name, cell: ({ figures }) => figureText(fact, figures[fact]) })),
  { label: estimate(text.columns.gates), cell: ({ gates }) => count(gates) },
  { label: estimate(facts.passengersPerGate.name), cell: ({ figures }) => figureText('passengersPerGate', figures.passengersPerGate) },
  { label: estimate(text.columns.score), cell: ({ score }) => String(score) },
  ...(usesOurWeights ? [] : [{ label: estimate(text.columns.ourScore), cell: ({ scoreWithOurWeights }: Candidate) => String(scoreWithOurWeights) }]),
];

function whyThisScore({ score, points, figures, traffic, gates, scoreWithMoreGates }: Candidate, { weights, comparedYears }: Ranking) {
  const rules = scoringRules(weights);
  const { firstYear, yearBefore, thisYear } = traffic;
  const measured = { gates, years: comparedYears - 1, first: count(firstYear.passengers), before: count(yearBefore.passengers), now: count(thisYear.passengers), seats: count(thisYear.seats) };
  const whyThesePoints = (fact: (typeof FACTS)[number]) => {
    const { noPoints, allPoints } = rules[FACTS.indexOf(fact)];
    return fillText(text.reasons[fact], { ...measured, figure: figureText(fact, figures[fact]), points: decimal(points[fact]), weight: decimal(weights[fact]), noPoints, allPoints });
  };
  return [
    ...MEASURED_FACTS.map(whyThesePoints), whyThesePoints('passengersPerGate'), fillText(text.reasons.score, { score, parts: FACTS.map((fact) => decimal(points[fact])).join(' + ') }),
    ...(scoreWithMoreGates === undefined ? [] : [fillText(text.reasons.fewGates, { gates, more: airportSettings.gateCheck.extraGates, score: scoreWithMoreGates })]),
  ];
}

function notesUnderTable({ weights, usesOurWeights, firstMonth, newestMonth, incomplete }: Ranking): TableResult['notes'] {
  const { assumptions, missing, sources } = text;
  const howTheScoreWorks = [
    assumptions.estimates, ...scoringRules(weights).map((rule) => fillText(text.rule, rule)), usesOurWeights ? assumptions.ourWeights : fillText(assumptions.yourWeights, { weights: weightsText(airportSettings.score.weightsPercent) }),
    fillText(assumptions.period, { from: monthOf(firstMonth), until: monthOf(newestMonth) }), fillText(assumptions.equal, { points: airportSettings.score.closeBelowPoints }),
  ];
  const whatIsMissing = [...incomplete.map((airport) => fillText(missing.incomplete, { airport: labelOf(airport) })), missing.gates, missing.terminal, missing.runways, missing.profit];
  return [
    { title: text.scoringTitle, items: howTheScoreWorks },
    { title: text.missingTitle, items: whatIsMissing },
    { title: text.sourcesTitle, items: [fillText(sources.traffic, { until: monthOf(newestMonth) }), sources.gates] },
  ];
}
