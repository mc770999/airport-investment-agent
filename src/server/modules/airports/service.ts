import { AirportDataMissingError, AirportNotFoundError, CongestionDataMissingError, LongFlightDistanceNotAllowedError, NewestMonthMissingError, SameAirportError, UnmetDemandNotEstimatedError, VeryFullLimitNotAllowedError } from '@/common/errors/errors';
import { congestionMeasureSchema } from '@/common/schemas/congestion-schema';
import { flightChoiceSchema } from '@/common/schemas/long-flight-schema';
import type { Congestion } from '@/common/types/congestion';
import type { LongFlightRulesChange, LongFlights } from '@/common/types/long-flight';
import type { DataPeriods } from '@/common/types/method';
import type { Ranking } from '@/common/types/ranking';
import type { Region } from '@/common/types/region';
import type { UnmetDemand } from '@/common/types/unmet-demand';
import { fetchTraffic } from '@/server/infra/traffic-api';
import { airportSettings } from './config';
import { findCongestionData, findDataPeriods, findExpansionData, findLongFlightData, findStatesWithRegion, findTrafficLoadData, findUnmetDemandData, saveTraffic } from './repository';
import type { CompareCongestionInput, CalculateLongFlightShareInput, LoadedTraffic, RankExpansionCandidatesInput, SetLongFlightRulesInput, SetVeryFullLimitInput, EstimateUnmetDemandInput } from './types';
import { describeCongestionAirport, countLongFlights, filterByFlightType, findHigherScore, isOurWeights, isSameRules, isSameWeights, listLongFlightDestinations, buildLongFlightSettings, measureCongestion, MONTHS_IN_YEAR, findMoreCongested, getOurWeights, scoreCandidate, scoreCongestion, listScoringRules, shareWeights, subtractMonths, sum, chooseComparedWeights, sumTrafficByYear, findClosureDuring, compareWithLargeAirports, listDelayClues, estimateTurnedAway, pickFullestLargeRoutes, findFullestMonth, pickLargestEstimates, findNearbyAirports, calculatePercent, summarizeRoutes, sumTotals, buildUnmetDemandRules, buildVeryFullSettings, calculateVeryFullShare, findAirportsWithoutNewestMonth } from './utils';

export async function getDataPeriods(): Promise<DataPeriods> {
  const { traffic, routes, delays } = await findDataPeriods(airportSettings.traffic.comparedYears);
  const requireLoaded = ({ firstMonth, newestMonth }: { firstMonth: string | null; newestMonth: string | null }) => {
    if (!firstMonth || !newestMonth) throw new AirportDataMissingError();
    return { firstMonth, newestMonth };
  };
  return { traffic: requireLoaded(traffic), routes: requireLoaded(routes), delays: requireLoaded(delays) };
}

async function loadTrafficFrom(codes: string[], firstMonth: string): Promise<LoadedTraffic> {
  const { minWithNewestMonthPercent } = airportSettings.traffic;
  if (codes.length === 0) throw new AirportDataMissingError();

  const rows = await fetchTraffic(codes, firstMonth);
  const { newestMonth, late, latePercent } = findAirportsWithoutNewestMonth(codes, rows);
  if (!newestMonth || latePercent > 100 - minWithNewestMonthPercent) throw new NewestMonthMissingError({ cause: late });

  await saveTraffic(rows);
  return { months: rows.length, airports: codes.length, firstMonth, newestMonth, withoutNewestMonth: late };
}

const findFirstLoadedMonth = () => `${new Date().getFullYear() - airportSettings.traffic.loadedYears}-01-01`;

export async function loadTraffic() {
  const { codes } = await findTrafficLoadData();
  return loadTrafficFrom(codes, findFirstLoadedMonth());
}

export async function updateTraffic() {
  const { codes, newestSaved } = await findTrafficLoadData();
  return loadTrafficFrom(codes, newestSaved ? subtractMonths(newestSaved, airportSettings.traffic.rereadMonths) : findFirstLoadedMonth());
}

export async function listRegions(): Promise<Region[]> {
  const states = await findStatesWithRegion();
  if (states.length === 0) throw new AirportDataMissingError();
  return [...Map.groupBy(states, ({ region }) => region)].map(([name, inRegion]) => ({ name, states: inRegion.map(({ code }) => code) }));
}

export async function rankExpansionCandidates({ region, weights = getOurWeights() }: RankExpansionCandidatesInput): Promise<Ranking> {
  const { comparedYears } = airportSettings.traffic;
  const { closeBelowPoints } = airportSettings.score;
  const { airports, traffic } = await findExpansionData(region, comparedYears);
  if (airports.length === 0 || traffic.length === 0) throw new AirportDataMissingError();

  const months = traffic.map(({ month }) => month).sort();
  const [firstMonth, newestMonth] = [months[0], months[months.length - 1]];
  const byAirport = Map.groupBy(traffic, ({ airportCode }) => airportCode);
  const measured = airports.map((airport) => ({ airport, years: sumTrafficByYear(byAirport.get(airport.code) ?? [], newestMonth, comparedYears) }));
  const candidates = measured.flatMap(({ airport, years }) => (years ? scoreCandidate(airport, years, weights) : [])).sort((a, b) => b.score - a.score || b.traffic.thisYear.passengers - a.traffic.thisYear.passengers);

  return {
    region, candidates, weights, rules: listScoringRules(weights), ourWeights: getOurWeights(), usesOurWeights: isOurWeights(weights), firstMonth, newestMonth,
    leaders: candidates.filter(({ score }) => candidates[0].score - score < closeBelowPoints),
    bestWithOurWeights: candidates.toSorted((a, b) => b.scoreWithOurWeights - a.scoreWithOurWeights).at(0),
    comparedYears, closeBelowPoints, extraGates: airportSettings.gateCheck.extraGates, incomplete: measured.filter(({ years }) => !years).map(({ airport }) => airport),
  };
}

export function chooseLongFlightRules({ asked: { minMiles, minHours, flights }, current }: SetLongFlightRulesInput): LongFlightRulesChange {
  const { ourRules, minMiles: shortest, maxMiles: longest, milesPerHour } = buildLongFlightSettings();
  if (minMiles === undefined && minHours === undefined && flights === undefined) return { rules: ourRules, milesPerHour };

  const kept = current ?? ourRules;
  const askedMiles = minHours === undefined ? minMiles : Math.round(minHours * milesPerHour);
  if (askedMiles !== undefined && (askedMiles < shortest || askedMiles > longest)) throw new LongFlightDistanceNotAllowedError();
  return { rules: { minMiles: askedMiles ?? kept.minMiles, flights: flights ?? kept.flights }, fromHours: minHours, milesPerHour };
}

export async function calculateLongFlightShare({ airport: code, rules: chosen }: CalculateLongFlightShareInput): Promise<LongFlights> {
  const { ourRules, milesPerHour } = buildLongFlightSettings();
  const rules = chosen ?? ourRules;
  const { comparedMiles, namedDestinations } = airportSettings.longFlight.notes;
  const { airport, routes, period, cities } = await findLongFlightData(code);
  if (!airport) throw new AirportNotFoundError();
  if (routes.length === 0) throw new AirportDataMissingError();

  const destinations = listLongFlightDestinations(routes, rules).slice(0, namedDestinations);

  return {
    airport, rules, ourRules, usesOurRules: isSameRules(rules, ourRules), milesPerHour, ...period,
    counts: flightChoiceSchema.options.map((flights) => countLongFlights(routes, { ...rules, flights })),
    answer: countLongFlights(routes, rules), ourAnswer: countLongFlights(routes, ourRules),
    otherLimit: { minMiles: comparedMiles, count: countLongFlights(routes, { ...rules, minMiles: comparedMiles }) },
    destinations: destinations.map((destination) => ({ ...destination, city: cities.get(destination.code) })),
    withoutSeatsFlights: sum(routes.filter(({ flightType }) => flightType === 'without_seats').map(({ flights }) => flights)),
    unknownDistanceFlights: sum(filterByFlightType(routes, rules.flights).filter(({ miles }) => miles === 0).map(({ flights }) => flights)),
  };
}

export async function compareCongestion({ firstAirport, secondAirport, measures = congestionMeasureSchema.options, chosenWeights }: CompareCongestionInput): Promise<Congestion> {
  if (firstAirport === secondAirport) throw new SameAirportError();
  const found = await findCongestionData([firstAirport, secondAirport]);
  const first = found.find(({ code }) => code === firstAirport);
  const second = found.find(({ code }) => code === secondAirport);
  if (!first || !second) throw new AirportNotFoundError();
  const [firstRow, secondRow] = [first.congestion, second.congestion];
  if (!firstRow || !secondRow) throw new CongestionDataMissingError();

  const { weightsPercent, scales, closeBelowPoints } = airportSettings.congestion.score;
  const compared = congestionMeasureSchema.options.filter((measure) => measures.includes(measure));
  const ourWeights = shareWeights(compared, weightsPercent, {});
  const { weights, chosenByAi, zeroWeightsReplaced } = chooseComparedWeights(compared, ourWeights, chosenWeights);
  const values = compared.map((measure) => ({ measure, first: measureCongestion(firstRow, measure), second: measureCongestion(secondRow, measure) }));
  const firstScore = scoreCongestion(values.map(({ measure, first }) => [measure, first]), weights, ourWeights);
  const secondScore = scoreCongestion(values.map(({ measure, second }) => [measure, second]), weights, ourWeights);

  return {
    first: describeCongestionAirport({ code: first.code, city: first.city }, firstRow),
    second: describeCongestionAirport({ code: second.code, city: second.city }, secondRow),
    measures: values.map((found) => ({
      ...found, more: findMoreCongested(found.first, found.second), weight: weights[found.measure], ourWeight: ourWeights[found.measure], scale: scales[found.measure],
      firstPoints: firstScore?.points[found.measure], secondPoints: secondScore?.points[found.measure],
    })),
    score: {
      first: firstScore, second: secondScore, more: findHigherScore(firstScore?.score, secondScore?.score),
      moreWithOurWeights: findHigherScore(firstScore?.scoreWithOurWeights, secondScore?.scoreWithOurWeights),
      usesOurWeights: isSameWeights(compared, weights, ourWeights), chosenByAi, zeroWeightsReplaced, closeBelowPoints,
    },
    firstMonth: firstRow.firstMonth, newestMonth: firstRow.newestMonth, monthsInPeriod: MONTHS_IN_YEAR,
    minRunwayFeet: airportSettings.congestion.runway.minLengthFeet, sameBelowPercent: airportSettings.congestion.comparison.sameBelowPercent,
  };
}

export function chooseVeryFullLimit({ percent }: SetVeryFullLimitInput) {
  const { ourPercent, minPercent, maxPercent } = buildVeryFullSettings();
  if (percent === undefined) return ourPercent;
  if (percent < minPercent || percent > maxPercent) throw new VeryFullLimitNotAllowedError();
  return percent;
}

export async function estimateUnmetDemand({ airport: code, veryFullPercent }: EstimateUnmetDemandInput): Promise<UnmetDemand> {
  const { route, comparison } = airportSettings.unmetDemand;
  const { ourPercent } = buildVeryFullSettings();
  const percent = veryFullPercent ?? ourPercent;
  const { airport, months, period: { firstMonth, newestMonth }, totals, places, congestion, largeAirportLevels, cities } =
    await findUnmetDemandData(code, { minMonthlyFlights: route.minMonthlyFlights, minLargeAirportPassengers: comparison.minPassengersAYear });
  if (!airport) throw new AirportNotFoundError();
  if (!firstMonth || !newestMonth) throw new AirportDataMissingError();
  if (months.length === 0) throw new UnmetDemandNotEstimatedError();

  const own = sumTotals(months);
  const turnedAway = estimateTurnedAway(months);
  const share = { low: calculatePercent(turnedAway.low, own.passengers), high: calculatePercent(turnedAway.high, own.passengers) };
  const routes = summarizeRoutes(months, percent);
  const fullestRoutes = pickFullestLargeRoutes(routes);
  const topRoutes = pickLargestEstimates(routes);
  const addCities = <Route extends { code: string }>(list: Route[]) => list.map((destination) => ({ ...destination, city: cities.get(destination.code) }));

  const delayRow = congestion.find(({ airportCode }) => airportCode === code);
  const delays = delayRow && delayRow.monthsWithDelayData > 0 ? { row: delayRow, coverage: describeCongestionAirport(airport, delayRow) } : undefined;

  return {
    airport, firstMonth, newestMonth, months: new Set(months.map(({ month }) => month)).size, monthsInPeriod: MONTHS_IN_YEAR,
    ...own,
    fullestMonth: findFullestMonth(months),
    fullestRoutes: addCities(fullestRoutes),
    veryFull: { percent, ourPercent, share: calculateVeryFullShare(months, percent), ourShare: calculateVeryFullShare(months, ourPercent), usesOurs: percent === ourPercent },
    estimate: { passengers: turnedAway, share },
    comparison: compareWithLargeAirports(share, largeAirportLevels),
    topRoutes: addCities(topRoutes),
    delays: delays && {
      measures: listDelayClues(delays.row, congestion), firstMonth: delays.row.firstMonth, newestMonth: delays.row.newestMonth,
      coveragePercent: delays.coverage.coveragePercent, isCoverageLow: delays.coverage.isCoverageLow,
    },
    closure: findClosureDuring(code, firstMonth, newestMonth),
    nearby: findNearbyAirports(code, places, totals),
    rules: buildUnmetDemandRules(),
  };
}
