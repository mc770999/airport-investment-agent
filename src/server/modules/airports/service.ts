import { AirportDataMissingError } from '@/common/errors/errors';
import type { Ranking } from '@/common/schemas/ranking-schema';
import type { Region } from '@/common/schemas/region-schema';
import { airportSettings } from './config';
import { findAirports, findStatesWithRegion, findTraffic } from './repository';
import type { RankCandidatesInput } from './schemas';
import { isOurWeights, ourWeights, scoreCandidate, scoringRules, yearTotals } from './utils';

export async function listRegions(): Promise<Region[]> {
  const states = await findStatesWithRegion();
  if (states.length === 0) throw new AirportDataMissingError();
  return [...Map.groupBy(states, ({ region }) => region)].map(([name, inRegion]) => ({ name, states: inRegion.map(({ code }) => code) }));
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
