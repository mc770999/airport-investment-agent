import { AirportDataMissingError, NewestMonthMissingError } from '@/common/errors/errors';
import type { Ranking } from '@/common/schemas/ranking-schema';
import { airportSettings } from './config';
import { fetchTraffic, findAirports, findNewestMonth, findTraffic, saveTraffic } from './repository';
import type { LoadedTraffic, RankCandidatesInput } from './schemas';
import { isOurWeights, monthsBefore, ourWeights, scoreCandidate, scoringRules, withoutNewestMonth, yearTotals } from './utils';

async function loadTrafficFrom(firstMonth: string): Promise<LoadedTraffic> {
  const { minWithNewestMonthPercent } = airportSettings.traffic;
  const codes = (await findAirports()).map(({ code }) => code);
  if (codes.length === 0) throw new AirportDataMissingError();

  const rows = await fetchTraffic(codes, firstMonth);
  const { newestMonth, late, latePercent } = withoutNewestMonth(codes, rows);
  if (!newestMonth || latePercent > 100 - minWithNewestMonthPercent) throw new NewestMonthMissingError({ cause: late });

  await saveTraffic(rows);
  return { months: rows.length, airports: codes.length, firstMonth, newestMonth, withoutNewestMonth: late };
}

export const loadTraffic = () => loadTrafficFrom(`${new Date().getFullYear() - airportSettings.traffic.loadedYears}-01-01`);

export async function updateTraffic() {
  const newestSaved = await findNewestMonth();
  return newestSaved ? loadTrafficFrom(monthsBefore(newestSaved, airportSettings.traffic.rereadMonths)) : loadTraffic();
}

export async function rankCandidates({ region, weights = ourWeights() }: RankCandidatesInput): Promise<Ranking> {
  const { comparedYears } = airportSettings.traffic;
  const { closeBelowPoints } = airportSettings.score;
  const airports = await findAirports(region);
  const traffic = await findTraffic(airports.map(({ code }) => code), comparedYears);
  if (airports.length === 0 || traffic.length === 0) throw new AirportDataMissingError();

  const months = traffic.map(({ month }) => month).sort();
  const [firstMonth, newestMonth] = [months[0], months[months.length - 1]];
  const byAirport = Map.groupBy(traffic, ({ airportCode }) => airportCode);
  const measured = airports.map((airport) => ({ airport, years: yearTotals(byAirport.get(airport.code) ?? [], newestMonth, comparedYears) }));
  const candidates = measured.flatMap(({ airport, years }) => (years ? scoreCandidate(airport, years, weights) : [])).sort((a, b) => b.score - a.score || b.traffic.thisYear.passengers - a.traffic.thisYear.passengers);

  return {
    region, candidates, weights, rules: scoringRules(weights), ourWeights: ourWeights(), usesOurWeights: isOurWeights(weights), firstMonth, newestMonth,
    leaders: candidates.filter(({ score }) => candidates[0].score - score < closeBelowPoints),
    bestWithOurWeights: candidates.toSorted((a, b) => b.scoreWithOurWeights - a.scoreWithOurWeights).at(0),
    comparedYears, closeBelowPoints, extraGates: airportSettings.gateCheck.extraGates, incomplete: measured.filter(({ years }) => !years).map(({ airport }) => airport),
  };
}
