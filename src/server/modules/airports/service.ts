import { airportSettings } from './config';
import { SCORED_REGION } from './constants';
import { fetchTraffic, findAirports, findTraffic, saveTraffic } from './repository';
import type { RankCandidatesInput } from './schemas';
import { scoreCandidate, weightsFrom, yearTotals } from './utils';

async function scoredAirports() {
  const airports = await findAirports(SCORED_REGION);
  if (airports.length === 0) throw new Error(`There are no airports with gates in ${SCORED_REGION}. Run npm run load:airports and npm run load:gates`);
  return airports;
}

export async function loadTraffic() {
  const airports = await scoredAirports();
  const rows = await fetchTraffic(airports.map(({ code }) => code), new Date().getFullYear() - airportSettings.traffic.loadedYears);
  const newestMonth = rows.map(({ month }) => month).sort().at(-1);
  const late = airports.filter(({ code }) => !rows.some(({ airportCode, month }) => airportCode === code && month === newestMonth)).map(({ code }) => code);
  if (late.length > 0) throw new Error(`Nothing was saved. The newest month is missing for ${late.join(', ')}`);

  await saveTraffic(rows);
  return { months: rows.length, airports: airports.length, newestMonth };
}

export async function rankCandidates({ weights: asked }: RankCandidatesInput) {
  const { comparedYears } = airportSettings.traffic;
  const [airports, traffic] = await Promise.all([scoredAirports(), findTraffic(comparedYears)]);
  if (traffic.length === 0) throw new Error('There is no airport traffic. Run npm run load:traffic');

  const months = traffic.map(({ month }) => month).sort();
  const [firstMonth, newestMonth] = [months[0], months[months.length - 1]];
  const weights = weightsFrom(asked);
  const byAirport = Map.groupBy(traffic, ({ airportCode }) => airportCode);
  const measured = airports.map((airport) => ({ airport, years: yearTotals(byAirport.get(airport.code) ?? [], newestMonth, comparedYears) }));
  const candidates = measured.flatMap(({ airport, years }) => (years ? scoreCandidate(airport, years, weights) : [])).sort((a, b) => b.score - a.score || b.traffic.thisYear.passengers - a.traffic.thisYear.passengers);

  return {
    region: SCORED_REGION, candidates, weights, usesOurWeights: Object.values(asked ?? {}).every((weight) => weight === undefined), firstMonth, newestMonth,
    leaders: candidates.filter(({ score }) => candidates[0].score - score < airportSettings.score.closeBelowPoints),
    bestWithOurWeights: candidates.toSorted((a, b) => b.scoreWithOurWeights - a.scoreWithOurWeights).at(0),
    comparedYears, incomplete: measured.filter(({ years }) => !years).map(({ airport }) => airport),
  };
}
