import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type Candidate, type rankCandidates } from '@/server/modules/airports/public';
import { count, labelOf, listOf, missingNames, monthOf, percent, unclearNames } from './words';

type Ranking = Awaited<ReturnType<typeof rankCandidates>>;

const text = messages.tools.rankCandidates;

const change = (value: number) => `${value > 0 ? '+' : ''}${percent(value)}`;
const lastOf = (values: number[]) => values[values.length - 1];
const namesOf = (airports: { city: string; code: string }[]) => listOf(airports.map(labelOf));

function reasonsOf({ region, score, places, comparedWith, growth, seatsFilled, passengersPerGate, gates, yearlyChanges }: Candidate, years: number) {
  const { reasons } = text;
  const lastChange = lastOf(yearlyChanges);
  return [
    fillText(reasons.score, { score, count: comparedWith, region }),
    fillText(reasons.growth, { growth: percent(growth), years, place: percent(places.growth, 0), changes: listOf(yearlyChanges.map(change)) }),
    fillText(reasons.seats, { seats: percent(seatsFilled), place: percent(places.seatsFilled, 0) }),
    fillText(reasons.gates, { passengers: count(passengersPerGate), gates, place: percent(places.passengersPerGate, 0) }),
    ...(gates <= airportSettings.ranking.fewGates ? [fillText(reasons.fewGates, { gates })] : []),
    ...(lastChange < 0 ? [fillText(reasons.shrank, { change: percent(-lastChange) })] : []),
  ];
}

const unscoredNames = ({ unscored }: Ranking) => unscored.map(({ reason, ...airport }) => fillText(text.missing[reason], { airport: labelOf(airport) }));
const tooSmallNames = ({ tooSmall, minPassengers }: Ranking) => tooSmall.map((airport) => fillText(text.missing.tooSmall, { airport, passengers: count(minPassengers) }));

function leadersSentence({ region, leaders, total }: Ranking) {
  const [best] = leaders;
  if (!region) return '';
  if (leaders.length === 1) return fillText(text.summary.first, { airport: labelOf(best), score: best.score, total, region });
  return fillText(text.summary.equal, { airports: namesOf(leaders), scores: listOf(leaders.map(({ score }) => String(score))), total, region });
}

function summaryOf(ranking: Ranking) {
  const { candidates, total, region, next, unclear, notFound } = ranking;
  const questions = unclearNames(unclear);
  if (candidates.length === 0) return [...questions, ...unscoredNames(ranking), ...tooSmallNames(ranking), ...missingNames(notFound)].join(' ') || text.summary.none;
  const sentences = region
    ? [leadersSentence(ranking), ...(next.length > 0 ? [fillText(next.length > 1 ? text.summary.nextEqual : text.summary.next, { airports: namesOf(next), score: next[0].score })] : [])]
    : candidates.map((candidate) => fillText(text.summary.named, { airport: labelOf(candidate), score: candidate.score, region: candidate.region }));
  return [...sentences, ...(total > candidates.length ? [fillText(text.summary.shown, { shown: candidates.length, total })] : []), ...questions].join(' ');
}

export function presentCandidates(ranking: Ranking): ToolResult {
  const { candidates, region, notFound, dataUntil, growth, minPassengers, moreUnscored, leadersWithoutGates } = ranking;
  const { columns, assumptions, missing, sources } = text;

  return {
    title: text.title,
    summary: summaryOf(ranking),
    columns: [columns.score, columns.growth, columns.seats, columns.perGate, columns.gates, columns.passengers, columns.recent].map((label) => ({ label, numeric: true })),
    rows: candidates.map((candidate) => ({
      name: labelOf(candidate),
      cells: [
        String(candidate.score), percent(candidate.growth), percent(candidate.seatsFilled), count(candidate.passengersPerGate), count(candidate.gates), count(candidate.passengers), change(lastOf(candidate.yearlyChanges)),
      ],
      reasons: reasonsOf(candidate, growth.years),
    })),
    notes: [
      {
        title: text.missingTitle,
        items: [
          ...missingNames(notFound), ...unscoredNames(ranking), ...(moreUnscored > 0 ? [fillText(missing.more, { count: moreUnscored })] : []), ...tooSmallNames(ranking),
          ...(region && candidates.length > 1 ? [fillText(missing.withoutGates, { airports: namesOf(leadersWithoutGates) })] : []), missing.terminal, missing.runways, missing.profit,
        ],
      },
      {
        title: text.assumptionsTitle,
        items: [
          assumptions.score, fillText(assumptions.growth, { from: monthOf(growth.yearEnds[0]), until: monthOf(dataUntil), years: growth.years }), assumptions.compared, fillText(assumptions.equal, { points: airportSettings.ranking.closeBelowScore }),
          ...(minPassengers > 0 ? [fillText(assumptions.size, { passengers: count(minPassengers) })] : []), assumptions.time,
        ],
      },
      { title: text.sourcesTitle, items: [fillText(sources.traffic, { dataUntil: monthOf(dataUntil) }), sources.gates] },
    ],
  };
}
