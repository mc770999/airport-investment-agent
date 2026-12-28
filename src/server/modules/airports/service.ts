import 'server-only';
import { REGIONS } from '@/common/data/regions';
import { figuresOf, hasFigures, normalFor } from './figures';
import { findOpenAirports } from './places-repository';
import { type FindAirportsInput, MIN_PASSENGERS, type RankCandidatesInput } from './schemas';
import { judgeAirport } from './scoring';
import { findAirportTraffic, findTrafficEnd } from './traffic-repository';
import type { AirportTraffic, Verdict } from './types';

const MAX_LISTED = 50;
const MAX_RANKED = 15;
const MAX_OPTIONS = 6;
const SHORTEST_NAME = 4;
const VERDICT_ORDER: Verdict[] = ['strong', 'possible', 'weak'];

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function findNamed(airports: AirportTraffic[], text: string) {
  const byCode = airports.filter(({ code }) => code === text.toUpperCase());
  if (byCode.length > 0) return byCode;
  const name = plain(text);
  const byCity = airports.filter(({ city }) => plain(city) === name || plain(city.split(',')[0]) === name);
  if (byCity.length > 0) return byCity;
  return name.length < SHORTEST_NAME ? [] : airports.filter((airport) => ` ${plain(airport.name)} `.includes(` ${name} `));
}

export async function rankCandidates({ region, airports: names = [], minPassengers = MIN_PASSENGERS, rankBy = 'addedPassengers' }: RankCandidatesInput) {
  const dataUntil = await findTrafficEnd();
  const traffic = await findAirportTraffic(dataUntil);
  const allPassengers = traffic.reduce((sum, { passengers }) => sum + passengers, 0);
  const compared = traffic.filter((airport) => airport.passengers >= MIN_PASSENGERS && hasFigures(airport)).map((airport) => figuresOf(airport, allPassengers));

  const matches = names.map((text) => ({ text, found: findNamed(traffic, text) }));
  const large = ({ passengers }: { passengers: number }) => passengers >= minPassengers;
  const named = matches.map(({ text, found }) => ({ text, found: found.some(large) ? found.filter(large) : found }));
  const unclear = named.filter(({ found }) => new Set(found.map(({ city }) => city)).size > 1).map(({ text, found }) => ({ text, options: found.slice(0, MAX_OPTIONS).map(({ city, code }) => `${city} (${code})`) }));
  const clear = named.filter(({ text }) => !unclear.some((other) => other.text === text));
  const namedCodes = new Set(clear.flatMap(({ found }) => found.map(({ code }) => code)));

  const states: readonly string[] = region ? REGIONS[region] : [];
  const ranked = compared
    .filter((airport) => large(airport) && (region ? airport.state !== null && states.includes(airport.state) : namedCodes.has(airport.code)))
    .map((airport) => judgeAirport(airport, normalFor(airport, compared)))
    .sort((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) || b[rankBy] - a[rankBy]);

  return {
    candidates: ranked.slice(0, MAX_RANKED), total: ranked.length, dataUntil, minPassengers, rankBy, unclear,
    notFound: clear.filter(({ found }) => found.length === 0).map(({ text }) => text),
    tooSmall: clear.filter(({ found }) => found.length > 0 && !found.some(large)).map(({ text }) => text),
  };
}

export async function findAirports({ region, state, place = '' }: FindAirportsInput) {
  const filter = region ? { region } : state ? { state } : { place };
  return { ...(await findOpenAirports(filter, MAX_LISTED)), searchedFor: region ?? state ?? place };
}
