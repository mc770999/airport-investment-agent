import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type Candidate, FACTS, figureText, MEASURED_FACTS, type rankCandidates, scoringRules, type Weights } from '@/server/modules/airports/public';
import { labelOf, listOf, monthOf } from './words';

type Ranking = Awaited<ReturnType<typeof rankCandidates>>;

const SHOWN_NEXT = 2;
const { facts, rankCandidates: text } = messages.tools;

const estimate = (label: string) => fillText(text.columns.estimate, { label });
const withScore = (airport: Candidate) => `${labelOf(airport)} ${airport.score}`;
const weightsText = (weights: Weights) => listOf(FACTS.map((fact) => `${facts[fact].name.toLowerCase()} ${percent(weights[fact])}`));

function reasonsOf({ score, points: parts, figures, traffic, gates, scoreWithoutGates, scoreWithMoreGates }: Candidate, { weights, comparedYears }: Ranking) {
  const rules = scoringRules(weights);
  const { firstYear, yearBefore, thisYear } = traffic;
  const measured = { gates, years: comparedYears - 1, first: count(firstYear.passengers), before: count(yearBefore.passengers), now: count(thisYear.passengers), seats: count(thisYear.seats) };
  const reasonOf = (fact: (typeof FACTS)[number]) => {
    const { noPoints, allPoints } = rules[FACTS.indexOf(fact)];
    return fillText(text.reasons[fact], { ...measured, figure: figureText(fact, figures[fact]), points: decimal(parts[fact]), weight: decimal(weights[fact]), noPoints, allPoints });
  };
  return [
    ...MEASURED_FACTS.map(reasonOf), reasonOf('passengersPerGate'), fillText(text.reasons.score, { score, parts: FACTS.map((fact) => decimal(parts[fact])).join(' + ') }),
    ...(scoreWithoutGates === undefined ? [] : [fillText(text.reasons.withoutGates, { score: scoreWithoutGates })]),
    ...(scoreWithMoreGates === undefined ? [] : [fillText(text.reasons.fewGates, { gates, more: airportSettings.gateCheck.extraGates, score: scoreWithMoreGates })]),
  ];
}

function summaryOf({ region, candidates, leaders, leadersWithoutGates, weights, usesOurWeights, bestWithOurWeights }: Ranking) {
  if (!bestWithOurWeights) return text.summary.none;
  const next = candidates.slice(leaders.length, leaders.length + SHOWN_NEXT);
  return [
    fillText(leaders.length > 1 ? text.summary.equal : text.summary.first, { airports: listOf(leaders.map(withScore)), total: candidates.length, region }),
    ...(next.length > 0 ? [fillText(text.summary.next, { airports: listOf(next.map(withScore)) })] : []),
    ...(leadersWithoutGates.length > 0 ? [fillText(text.summary.withoutGates, { airports: listOf(leadersWithoutGates.map((airport) => `${labelOf(airport)} ${airport.scoreWithoutGates}`)) })] : []),
    ...(usesOurWeights ? [] : [fillText(text.summary.yourWeights, { weights: weightsText(weights), airport: labelOf(bestWithOurWeights), score: bestWithOurWeights.scoreWithOurWeights })]),
  ].join(' ');
}

export function presentCandidates(ranking: Ranking): TableResult {
  const { candidates, weights, usesOurWeights, firstMonth, newestMonth, incomplete } = ranking;
  const { columns, assumptions, missing, sources } = text;

  return {
    kind: 'table',
    title: text.title,
    summary: summaryOf(ranking),
    columns: [
      columns.passengers, ...MEASURED_FACTS.map((fact) => facts[fact].name), estimate(columns.gates), estimate(facts.passengersPerGate.name), estimate(columns.score), estimate(columns.withoutGates),
      ...(usesOurWeights ? [] : [estimate(columns.ourScore)]),
    ].map((label) => ({ label, numeric: true })),
    rows: candidates.map((candidate) => ({
      name: labelOf(candidate),
      cells: [
        count(candidate.traffic.thisYear.passengers), ...MEASURED_FACTS.map((fact) => figureText(fact, candidate.figures[fact])), count(candidate.gates),
        figureText('passengersPerGate', candidate.figures.passengersPerGate), String(candidate.score), String(candidate.scoreWithoutGates ?? text.noScore), ...(usesOurWeights ? [] : [String(candidate.scoreWithOurWeights)]),
      ],
      reasons: reasonsOf(candidate, ranking),
    })),
    notes: [
      {
        title: text.scoringTitle,
        items: [
          assumptions.estimates, ...scoringRules(weights).map((rule) => fillText(text.rule, rule)), usesOurWeights ? assumptions.ourWeights : fillText(assumptions.yourWeights, { weights: weightsText(airportSettings.score.weightsPercent) }),
          fillText(assumptions.period, { from: monthOf(firstMonth), until: monthOf(newestMonth) }), fillText(assumptions.equal, { points: airportSettings.score.closeBelowPoints }),
        ],
      },
      { title: text.missingTitle, items: [...incomplete.map((airport) => fillText(missing.incomplete, { airport: labelOf(airport) })), missing.gates, missing.terminal, missing.runways, missing.profit] },
      { title: text.sourcesTitle, items: [fillText(sources.traffic, { until: monthOf(newestMonth) }), sources.gates] },
    ],
  };
}
