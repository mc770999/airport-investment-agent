import { airportSettings } from './config';
import type { AirportTraffic } from './types';

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function findNamed(airports: AirportTraffic[], text: string) {
  const byCode = airports.filter(({ code }) => code === text.toUpperCase());
  if (byCode.length > 0) return byCode;
  const name = plain(text);
  const byCity = airports.filter(({ city }) => plain(city) === name || plain(city.split(',')[0]) === name);
  if (byCity.length > 0) return byCity;
  return name.length < airportSettings.names.minPartialMatchCharacters ? [] : airports.filter((airport) => ` ${plain(airport.name)} `.includes(` ${name} `));
}

export function matchNames(airports: AirportTraffic[], names: string[], minPassengers: number) {
  const large = ({ passengers }: AirportTraffic) => passengers >= minPassengers;
  const matches = names.map((text) => {
    const found = findNamed(airports, text);
    return { text, found: found.some(large) ? found.filter(large) : found };
  });
  const isUnclear = ({ found }: (typeof matches)[number]) => new Set(found.map(({ city }) => city)).size > 1;

  return {
    clear: matches.filter((match) => match.found.length > 0 && !isUnclear(match)),
    unclear: matches.filter(isUnclear).map(({ text, found }) => ({ text, options: found.slice(0, airportSettings.names.maxUnclearOptions).map(({ city, code }) => `${city} (${code})`) })),
    notFound: matches.filter(({ found }) => found.length === 0).map(({ text }) => text),
  };
}
