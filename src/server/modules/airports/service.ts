import { AirportDataMissingError, NewestMonthMissingError } from '@/common/errors/errors';
import type { Region } from '@/common/schemas/region-schema';
import type { Weights } from '@/common/schemas/weights-schema';
import { airportSettings } from './config';
import { fetchTraffic, findAirports, findTraffic, saveTraffic } from './repository';
import { isOurWeights, ourWeights, scoreCandidate, scoringRules, withoutNewestMonth, yearTotals } from './utils';

export async function loadTraffic() {
  const { loadedYears, minWithNewestMonthPercent } = airportSettings.traffic;
  const codes = (await findAirports()).map(({ code }) => code);
  if (codes.length === 0) throw new AirportDataMissingError();

  const rows = await fetchTraffic(codes, new Date().getFullYear() - loadedYears);
  const { newestMonth, late, latePercent } = withoutNewestMonth(codes, rows);
  if (latePercent > 100 - minWithNewestMonthPercent) throw new NewestMonthMissingError({ cause: late });

  await saveTraffic(rows);
  return { months: rows.length, airports: codes.length, newestMonth, withoutNewestMonth: late };
}

export async function rankCandidates(region: Region, weights: Weights = ourWeights()) {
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
