import { AirportDataMissingError, AirportNotFoundError, CongestionDataMissingError, LongFlightDistanceNotAllowedError, SameAirportError } from '@/common/errors/errors';
import { congestionMeasureSchema } from '@/common/schemas/congestion-schema';
import { flightChoiceSchema } from '@/common/schemas/long-flight-schema';
import type { Congestion } from '@/common/types/congestion';
import type { LongFlightRulesChange, LongFlights } from '@/common/types/long-flight';
import type { Ranking } from '@/common/types/ranking';
import type { Region } from '@/common/types/region';
import { airportSettings } from './config';
import { findAirport, findAirports, findCities, findCongestion, findLongFlightPeriod, findLongFlightRoutes, findStatesWithRegion, findTraffic } from './repository';
import type { CompareCongestionInput, LongFlightShareInput, RankCandidatesInput, SetLongFlightRulesInput } from './types';
import { congestionAirport, countLongFlights, flightsOfType, higherScore, isOurWeights, isSameRules, isSameWeights, longFlightDestinations, longFlightSettings, measureCongestion, MONTHS_IN_YEAR, moreCongested, ourWeights, scoreCandidate, scoreCongestion, scoringRules, shareWeights, sum, weightsForCompared, yearTotals } from './utils';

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

export function chooseLongFlightRules({ asked: { minMiles, minHours, flights }, current }: SetLongFlightRulesInput): LongFlightRulesChange {
  const { ourRules, minMiles: shortest, maxMiles: longest, milesPerHour } = longFlightSettings();
  if (minMiles === undefined && minHours === undefined && flights === undefined) return { rules: ourRules, milesPerHour };

  const kept = current ?? ourRules;
  const askedMiles = minHours === undefined ? minMiles : Math.round(minHours * milesPerHour);
  if (askedMiles !== undefined && (askedMiles < shortest || askedMiles > longest)) throw new LongFlightDistanceNotAllowedError();
  return { rules: { minMiles: askedMiles ?? kept.minMiles, flights: flights ?? kept.flights }, fromHours: minHours, milesPerHour };
}

export async function longFlightShare({ airport: code, rules: chosen }: LongFlightShareInput): Promise<LongFlights> {
  const { ourRules, milesPerHour } = longFlightSettings();
  const rules = chosen ?? ourRules;
  const { comparedMiles, namedDestinations } = airportSettings.longFlight.notes;
  const [airport] = await findAirport(code);
  if (!airport) throw new AirportNotFoundError();
  const [routes, [period]] = await Promise.all([findLongFlightRoutes(code), findLongFlightPeriod()]);
  if (routes.length === 0) throw new AirportDataMissingError();

  const destinations = longFlightDestinations(routes, rules).slice(0, namedDestinations);
  const cities = new Map((await findCities(destinations.map((destination) => destination.code))).map((found) => [found.code, found.city]));

  return {
    airport, rules, ourRules, usesOurRules: isSameRules(rules, ourRules), milesPerHour, ...period,
    counts: flightChoiceSchema.options.map((flights) => countLongFlights(routes, { ...rules, flights })),
    answer: countLongFlights(routes, rules), ourAnswer: countLongFlights(routes, ourRules),
    otherLimit: { minMiles: comparedMiles, count: countLongFlights(routes, { ...rules, minMiles: comparedMiles }) },
    destinations: destinations.map((destination) => ({ ...destination, city: cities.get(destination.code) })),
    withoutSeatsFlights: sum(routes.filter(({ flightType }) => flightType === 'without_seats').map(({ flights }) => flights)),
    unknownDistanceFlights: sum(flightsOfType(routes, rules.flights).filter(({ miles }) => miles === 0).map(({ flights }) => flights)),
  };
}

export async function compareCongestion({ firstAirport, secondAirport, measures = congestionMeasureSchema.options, chosenWeights }: CompareCongestionInput): Promise<Congestion> {
  if (firstAirport === secondAirport) throw new SameAirportError();
  const codes = [firstAirport, secondAirport];
  const [[first], [second]] = await Promise.all(codes.map(findAirport));
  if (!first || !second) throw new AirportNotFoundError();
  const rows = await findCongestion(codes);
  const firstRow = rows.find(({ airportCode }) => airportCode === firstAirport);
  const secondRow = rows.find(({ airportCode }) => airportCode === secondAirport);
  if (!firstRow || !secondRow) throw new CongestionDataMissingError();

  const { weightsPercent, scales, closeBelowPoints } = airportSettings.congestion.score;
  const compared = congestionMeasureSchema.options.filter((measure) => measures.includes(measure));
  const ourWeights = shareWeights(compared, weightsPercent, {});
  const { weights, chosenByAi, zeroWeightsReplaced } = weightsForCompared(compared, ourWeights, chosenWeights);
  const values = compared.map((measure) => ({ measure, first: measureCongestion(firstRow, measure), second: measureCongestion(secondRow, measure) }));
  const firstScore = scoreCongestion(values.map(({ measure, first }) => [measure, first]), weights, ourWeights);
  const secondScore = scoreCongestion(values.map(({ measure, second }) => [measure, second]), weights, ourWeights);

  return {
    first: congestionAirport(first, firstRow),
    second: congestionAirport(second, secondRow),
    measures: values.map((found) => ({
      ...found, more: moreCongested(found.first, found.second), weight: weights[found.measure], ourWeight: ourWeights[found.measure], scale: scales[found.measure],
      firstPoints: firstScore?.points[found.measure], secondPoints: secondScore?.points[found.measure],
    })),
    score: {
      first: firstScore, second: secondScore, more: higherScore(firstScore?.score, secondScore?.score),
      moreWithOurWeights: higherScore(firstScore?.scoreWithOurWeights, secondScore?.scoreWithOurWeights),
      usesOurWeights: isSameWeights(compared, weights, ourWeights), chosenByAi, zeroWeightsReplaced, closeBelowPoints,
    },
    firstMonth: firstRow.firstMonth, newestMonth: firstRow.newestMonth, monthsInPeriod: MONTHS_IN_YEAR,
    minRunwayFeet: airportSettings.congestion.runway.minLengthFeet, sameBelowPercent: airportSettings.congestion.comparison.sameBelowPercent,
  };
}
