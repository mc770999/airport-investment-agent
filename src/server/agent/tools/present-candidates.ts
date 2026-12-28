import { fillText } from '@/common/lib/fill-text';
import { count, decimal, percent } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type Candidate, FACTS, figureText, type rankCandidates, scoringRules, type Weights } from '@/server/modules/airports/public';
import { labelOf, listOf, monthOf } from './words';

type Ranking = Awaited<ReturnType<typeof rankCandidates>>;

const SHOWN_NEXT = 2;
const { facts, rankCandidates: text } = messages.tools;

const withScore = (airport: Candidate) => `${labelOf(airport)} ${airport.score}`;
const weightsText = (weights: Weights) => listOf(FACTS.map((fact) => `${facts[fact].name.toLowerCase()} ${percent(weights[fact])}`));

function reasonsOf({ score, points: parts, figures, gates, scoreWithMoreGates }: Candidate, weights: Weights) {
  const rules = scoringRules(weights);
  return [
    fillText(text.reasons.score, { score, parts: FACTS.map((fact) => decimal(parts[fact])).join(' + ') }),
    ...FACTS.map((fact, i) =>
      fillText(text.reasons[fact], { figure: figureText(fact, figures[fact]), gates, points: decimal(parts[fact]), weight: decimal(weights[fact]), noPoints: rules[i].noPoints, allPoints: rules[i].allPoints }),
    ),
    ...(scoreWithMoreGates === undefined ? [] : [fillText(text.reasons.fewGates, { gates, more: airportSettings.gateCheck.extraGates, score: scoreWithMoreGates })]),
  ];
}

function summaryOf({ region, candidates, leaders, weights, usesOurWeights, bestWithOurWeights }: Ranking) {
  if (!bestWithOurWeights) return text.summary.none;
  const next = candidates.slice(leaders.length, leaders.length + SHOWN_NEXT);
  return [
    fillText(leaders.length > 1 ? text.summary.equal : text.summary.first, { airports: listOf(leaders.map(withScore)), total: candidates.length, region }),
    ...(next.length > 0 ? [fillText(text.summary.next, { airports: listOf(next.map(withScore)) })] : []),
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
    columns: [columns.score, ...(usesOurWeights ? [] : [columns.ourScore]), ...FACTS.map((fact) => facts[fact].name), columns.gates, columns.passengers].map((label) => ({ label, numeric: true })),
    rows: candidates.map((candidate) => ({
      name: labelOf(candidate),
      cells: [
        String(candidate.score), ...(usesOurWeights ? [] : [String(candidate.scoreWithOurWeights)]), ...FACTS.map((fact) => figureText(fact, candidate.figures[fact])), count(candidate.gates), count(candidate.passengers),
      ],
      reasons: reasonsOf(candidate, weights),
    })),
    notes: [
      {
        title: text.scoringTitle,
        items: [
          ...scoringRules(weights).map((rule) => fillText(text.rule, rule)), usesOurWeights ? assumptions.ourWeights : fillText(assumptions.yourWeights, { weights: weightsText(airportSettings.score.weightsPercent) }),
          fillText(assumptions.period, { from: monthOf(firstMonth), until: monthOf(newestMonth) }), fillText(assumptions.equal, { points: airportSettings.score.closeBelowPoints }),
        ],
      },
      { title: text.missingTitle, items: [...incomplete.map((airport) => fillText(missing.incomplete, { airport: labelOf(airport) })), missing.gates, missing.terminal, missing.runways, missing.profit] },
      { title: text.sourcesTitle, items: [fillText(sources.traffic, { until: monthOf(newestMonth) }), sources.gates] },
    ],
  };
}
