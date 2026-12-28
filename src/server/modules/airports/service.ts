import { AirportDataMissingError, NewestMonthMissingError } from '@/common/errors/errors';
import type { Weights } from '@/common/schemas/weights-schema';
import { airportSettings } from './config';
import { SCORED_REGION } from './constants';
import { fetchTraffic, findAirports, findTraffic, saveTraffic } from './repository';
import { isOurWeights, ourWeights, scoreCandidate, scoringRules, yearTotals } from './utils';

async function scoredAirports() {
  const airports = await findAirports(SCORED_REGION);
  if (airports.length === 0) throw new AirportDataMissingError();
  return airports;
}

export async function loadTraffic() {
  const airports = await scoredAirports();
  const rows = await fetchTraffic(airports.map(({ code }) => code), new Date().getFullYear() - airportSettings.traffic.loadedYears);
  const newestMonth = rows.map(({ month }) => month).sort().at(-1);
  const late = airports.filter(({ code }) => !rows.some(({ airportCode, month }) => airportCode === code && month === newestMonth)).map(({ code }) => code);
  if (late.length > 0) throw new NewestMonthMissingError({ cause: late });

  await saveTraffic(rows);
  return { months: rows.length, airports: airports.length, newestMonth };
}

export async function rankCandidates(weights: Weights = ourWeights()) {
  const { comparedYears } = airportSettings.traffic;
  const { closeBelowPoints } = airportSettings.score;
  const [airports, traffic] = await Promise.all([scoredAirports(), findTraffic(comparedYears)]);
  if (traffic.length === 0) throw new AirportDataMissingError();

  const months = traffic.map(({ month }) => month).sort();
  const [firstMonth, newestMonth] = [months[0], months[months.length - 1]];
  const byAirport = Map.groupBy(traffic, ({ airportCode }) => airportCode);
  const measured = airports.map((airport) => ({ airport, years: yearTotals(byAirport.get(airport.code) ?? [], newestMonth, comparedYears) }));
  const candidates = measured.flatMap(({ airport, years }) => (years ? scoreCandidate(airport, years, weights) : [])).sort((a, b) => b.score - a.score || b.traffic.thisYear.passengers - a.traffic.thisYear.passengers);

  return {
    region: SCORED_REGION, candidates, weights, rules: scoringRules(weights), ourWeights: ourWeights(), usesOurWeights: isOurWeights(weights), firstMonth, newestMonth,
    leaders: candidates.filter(({ score }) => candidates[0].score - score < closeBelowPoints),
    bestWithOurWeights: candidates.toSorted((a, b) => b.scoreWithOurWeights - a.scoreWithOurWeights).at(0),
    comparedYears, closeBelowPoints, extraGates: airportSettings.gateCheck.extraGates, incomplete: measured.filter(({ years }) => !years).map(({ airport }) => airport),
  };
}
