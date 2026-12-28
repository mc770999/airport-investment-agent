import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { airportSettings, type compareCongestion } from '@/server/modules/airports/public';
import { labelOf, listOf, missingNames, monthOf, percent, unclearNames } from './words';

type Comparison = Awaited<ReturnType<typeof compareCongestion>>;

const text = messages.tools.compareCongestion;
const TONES = { high: 'good', medium: 'neutral', low: 'weak' } as const;

const minutes = (value: number) => fillText(text.minutes, { minutes: value.toFixed(1) });

const unscoredNames = ({ noDelayData, notCompared }: Comparison) => [
  ...noDelayData.map((airport) => fillText(text.missing.delays, { airport })),
  ...notCompared.map((airport) => fillText(text.missing.others, { airport: labelOf(airport) })),
];

function rankingOf(airports: Comparison['airports']) {
  const { summary } = text;
  const [first, second] = airports;
  const compared = { first: labelOf(first), second: labelOf(second), firstScore: first.score, secondScore: second.score };
  if (airports.length === 2) return fillText(first.score - second.score < airportSettings.congestion.closeBelowScore ? summary.close : summary.more, compared);
  const leaders = airports.filter(({ score }) => first.score - score < airportSettings.congestion.closeBelowScore);
  if (leaders.length > 1) return fillText(summary.mostClose, { airports: listOf(leaders.map(labelOf)), scores: listOf(leaders.map(({ score }) => String(score))) });
  const followers = airports.filter(({ score }) => score === second.score);
  return followers.length > 1 ? fillText(summary.mostThenTied, { ...compared, airports: listOf(followers.map(labelOf)) }) : fillText(summary.most, compared);
}

function summaryOf(comparison: Comparison) {
  const { airports, unclear, notFound } = comparison;
  const [first, second] = airports;
  if (!first) return [...unclearNames(unclear), ...missingNames(notFound), ...unscoredNames(comparison)].join(' ');
  const main = second ? rankingOf(airports) : fillText(text.summary.level, { airport: labelOf(first), level: text.levels[first.level], score: first.score });
  return [main, ...unclearNames(unclear)].join(' ');
}

export function presentCongestion(comparison: Comparison): ToolResult {
  const { airports, comparedWith, dataUntil, notFound } = comparison;
  const { columns, notes, missing, assumptions } = text;

  return {
    title: text.title,
    summary: summaryOf(comparison),
    columns: [columns.score, columns.extraTaxi, columns.late, columns.airTraffic, columns.coverage].map((label) => ({ label, numeric: true })),
    rows: airports.map((airport) => {
      const figures = { extraTaxi: minutes(airport.extraTaxi), late: percent(airport.lateShare), airTraffic: minutes(airport.airTrafficDelay), coverage: percent(airport.coverage, 0) };
      return {
        name: labelOf(airport),
        tag: { label: text.levels[airport.level], tone: TONES[airport.level] },
        cells: [String(airport.score), figures.extraTaxi, figures.late, figures.airTraffic, figures.coverage],
        reasons: [
          fillText(text.reason, {
            ...figures, score: airport.score, extraTaxiPlace: percent(airport.places.extraTaxi, 0), latePlace: percent(airport.places.lateShare, 0), airTrafficPlace: percent(airport.places.airTrafficDelay, 0),
          }),
        ],
      };
    }),
    notes: [
      { title: text.missingTitle, items: [...missingNames(notFound), ...unscoredNames(comparison), missing.coverage, missing.terminal, missing.limits] },
      { title: text.assumptionsTitle, items: [fillText(assumptions.score, { airports: comparedWith }), assumptions.taxi, fillText(assumptions.levels, { high: airportSettings.congestion.highFromScore, low: airportSettings.congestion.mediumFromScore }), fillText(assumptions.close, { points: airportSettings.congestion.closeBelowScore })] },
      { title: messages.tools.notes, items: [fillText(notes.source, { dataUntil: monthOf(dataUntil) })] },
    ],
  };
}
