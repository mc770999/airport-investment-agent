import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';

const FAA_SERVICES = 'https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services';
const FAA_AIRPORTS = `${FAA_SERVICES}/US_Airport/FeatureServer/0`;
const FAA_RUNWAYS = `${FAA_SERVICES}/Runways/FeatureServer/0`;
const REAL_RUNWAY = /^\d{1,2}[LCR]?\/\d{1,2}[LCR]?$/;
const KM_PER_DEGREE = 111;

const FAA_IDENTS: Record<string, string> = { AZA: 'IWA', DQL: 'LHD', HHH: 'HXD', HIK: 'HNL', SCE: 'UNV', USA: 'JQF' };

type Airport = { code: string; latitude: number; longitude: number };
export type FaaAirport = { attributes: { GLOBAL_ID: string; IDENT: string }; geometry: { x: number; y: number } };
export type FaaRunway = { attributes: { AIRPORT_ID: string; DESIGNATOR: string; LENGTH: number; WIDTH: number; DIM_UOM: string } };

const identOf = (code: string) => FAA_IDENTS[code] ?? code;
const listOf = (values: string[]) => values.map((value) => `'${value}'`).join();

async function queryAll<Feature>(layer: string, query: Record<string, string>) {
  const { maxAttempts } = loadSettings.request;
  let features: Feature[] = [];
  for (let attempt = 1; ; ) {
    const form = new URLSearchParams({ ...query, orderByFields: 'OBJECTID', resultOffset: String(features.length), f: 'json' });
    const answer = JSON.parse((await fetchAgain(`${layer}/query`, { method: 'POST', body: form })).body.toString('utf8'));
    if (Array.isArray(answer.features)) {
      features = features.concat(answer.features);
      if (!answer.exceededTransferLimit) return features;
    } else {
      if (attempt++ === maxAttempts) throw new Error(`The FAA did not answer with data: ${JSON.stringify(answer.error)}`);
      await new Promise((resolve) => setTimeout(resolve, loadSettings.runways.rateLimitWaitMs));
    }
  }
}

export async function fetchFaaRunways(codes: string[]) {
  const size = loadSettings.runways.airportsPerRequest;
  let faaAirports: FaaAirport[] = [];
  let faaRunways: FaaRunway[] = [];
  for (let start = 0; start < codes.length; start += size) {
    const found = await queryAll<FaaAirport>(FAA_AIRPORTS, { where: `IDENT in (${listOf(codes.slice(start, start + size).map(identOf))})`, outFields: 'GLOBAL_ID,IDENT', outSR: '4326' });
    faaAirports = faaAirports.concat(found);
    if (found.length === 0) continue;
    const where = `AIRPORT_ID in (${listOf(found.map(({ attributes }) => attributes.GLOBAL_ID))})`;
    faaRunways = faaRunways.concat(await queryAll<FaaRunway>(FAA_RUNWAYS, { where, outFields: 'AIRPORT_ID,DESIGNATOR,LENGTH,WIDTH,DIM_UOM', returnGeometry: 'false' }));
  }
  return { faaAirports, faaRunways };
}

const kmBetween = ({ latitude, longitude }: Airport, { x, y }: FaaAirport['geometry']) =>
  KM_PER_DEGREE * Math.hypot(latitude - y, (longitude - x) * Math.cos((latitude * Math.PI) / 180));

export function matchRunways(airports: Airport[], faaAirports: FaaAirport[], faaRunways: FaaRunway[]) {
  const byIdent = new Map(faaAirports.map((airport) => [airport.attributes.IDENT, airport]));
  const byAirport = Map.groupBy(faaRunways.filter(({ attributes }) => REAL_RUNWAY.test(attributes.DESIGNATOR)), ({ attributes }) => attributes.AIRPORT_ID);
  const problems: string[] = [];

  const rows = airports.flatMap((airport) => {
    const ident = identOf(airport.code);
    const faa = byIdent.get(ident);
    if (!faa) {
      problems.push(`${airport.code}: the FAA has no airport ${ident}`);
      return [];
    }
    const km = kmBetween(airport, faa.geometry);
    if (km > loadSettings.runways.sameAirportWithinKm) {
      problems.push(`${airport.code}: the FAA airport ${ident} is ${km.toFixed(1)} km away`);
      return [];
    }
    const own = byAirport.get(faa.attributes.GLOBAL_ID) ?? [];
    if (own.length === 0) problems.push(`${airport.code} has no runway`);
    return own.map(({ attributes }) => {
      if (attributes.DIM_UOM !== 'FT') throw new Error(`${airport.code}: a runway is measured in ${attributes.DIM_UOM}, not feet`);
      return { airportCode: airport.code, name: attributes.DESIGNATOR, lengthFeet: attributes.LENGTH, widthFeet: attributes.WIDTH, sourceUrl: FAA_RUNWAYS };
    });
  });
  return { rows, problems };
}
