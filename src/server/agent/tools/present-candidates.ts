import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { type Candidate, CLOSE_POINTS, HEAVY_GATE_USE, type rankCandidates } from '@/server/modules/airports/public';

type Ranking = Awaited<ReturnType<typeof rankCandidates>>;

const text = messages.tools.rankCandidates;
const TONES = { strong: 'good', possible: 'neutral', weak: 'weak' } as const;

const count = (value: number) => value.toLocaleString('en-US');
const percent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;
const change = (value: number) => `${value > 0 ? '+' : ''}${percent(value)}`;
const compared = (value: number, normal: number) => (value > normal ? text.above : text.below);
const labelOf = ({ city, code }: Candidate) => `${city} (${code})`;
const listOf = (items: string[], type: 'conjunction' | 'disjunction' = 'conjunction') => new Intl.ListFormat('en-US', { type }).format(items);
const namesOf = (candidates: Candidate[]) => listOf(candidates.map(labelOf));
const monthOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function reasonsOf({ growth, seatsFilled, normal, gateUse, checks, closeCall }: Candidate) {
  const demand = fillText(text.reasons.demand, {
    growth: percent(growth, 2), growthCompared: compared(growth, normal.growth), normalGrowth: percent(normal.growth, 2),
    seats: percent(seatsFilled), seatsCompared: compared(seatsFilled, normal.seatsFilled), normalSeats: percent(normal.seatsFilled),
  });
  const gates = gateUse ? fillText(text.reasons.gates, { planes: gateUse.daytimePlanes, gates: gateUse.gates }) : text.reasons.noGates;
  return [demand, gates, ...(checks.finances === 'noData' ? [text.reasons.noFinances] : []), ...(closeCall ? [text.reasons.closeCall] : [])];
}

function summaryOf({ candidates, total, unclear }: Ranking) {
  const questions = unclear.map(({ text: name, options }) => fillText(text.summary.unclear, { name, options: listOf(options, 'disjunction') }));
  if (candidates.length === 0) return questions.length > 0 ? questions.join(' ') : text.summary.none;
  const strong = candidates.filter(({ verdict }) => verdict === 'strong');
  const possible = candidates.filter(({ verdict }) => verdict === 'possible');
  return [
    strong.length > 0 ? fillText(text.summary.strong, { airports: namesOf(strong) }) : text.summary.noStrong,
    possible.length > 0 ? fillText(text.summary.possible, { airports: namesOf(possible) }) : text.summary.noPossible,
    ...(total > candidates.length ? [fillText(text.summary.first, { shown: candidates.length, total })] : []),
    ...questions,
  ].join(' ');
}

export function presentCandidates(ranking: Ranking): ToolResult {
  const { candidates, notFound, tooSmall, dataUntil, minPassengers, rankBy } = ranking;
  const { columns, assumptions, missing, sources } = text;

  return {
    title: text.title,
    summary: summaryOf(ranking),
    columns: [
      { label: columns.passengers, numeric: true }, { label: columns.added, numeric: true }, { label: columns.growth, numeric: true },
      { label: columns.recent, numeric: true }, { label: columns.seats, numeric: true }, { label: columns.demand, numeric: false },
      { label: columns.gates, numeric: false }, { label: columns.finances, numeric: false },
    ],
    rows: candidates.map((candidate) => ({
      name: labelOf(candidate),
      tag: { label: text.verdicts[candidate.verdict], tone: TONES[candidate.verdict] },
      cells: [
        count(candidate.passengers), count(candidate.addedPassengers), percent(candidate.growth, 2), change(candidate.recentChange), percent(candidate.seatsFilled),
        text.statuses[candidate.checks.demand], text.statuses[candidate.checks.gates], text.statuses[candidate.checks.finances],
      ],
      reasons: reasonsOf(candidate),
    })),
    notes: [
      { title: text.missingTitle, items: [...notFound.map((airport) => fillText(missing.airport, { airport })), ...tooSmall.map((airport) => fillText(missing.tooSmall, { airport, passengers: count(minPassengers) })), missing.gates, missing.finances, missing.profit] },
      {
        title: text.assumptionsTitle,
        items: [
          fillText(assumptions.size, { passengers: count(minPassengers) }), assumptions.compared, fillText(assumptions.gates, { share: percent(HEAVY_GATE_USE * 100, 0) }),
          fillText(assumptions.close, { points: CLOSE_POINTS }), assumptions.order[rankBy],
        ],
      },
      { title: text.sourcesTitle, items: [fillText(sources.traffic, { dataUntil: monthOf(dataUntil) }), sources.forecast, sources.gates] },
    ],
  };
}
