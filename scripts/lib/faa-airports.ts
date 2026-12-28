import { loadSettings } from './config.ts';

const LAYER = 'https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/US_Airport/FeatureServer/0/query';
const KM_PER_DEGREE = 111;

type FaaAirport = { code: string; publicUse: boolean; latitude: number; longitude: number };
type Feature = { attributes: { IDENT: string; PRIVATEUSE: number }; geometry: { x: number; y: number } };

async function fetchPage(offset: number): Promise<Feature[]> {
  const query = new URLSearchParams({
    where: "TYPE_CODE IN ('AD','SP')", outFields: 'IDENT,PRIVATEUSE', orderByFields: 'OBJECTID', outSR: '4326', f: 'json', resultOffset: String(offset), resultRecordCount: String(loadSettings.faaAirports.pageRows),
  });
  const response = await fetch(`${LAYER}?${query}`, { signal: AbortSignal.timeout(loadSettings.faaAirports.requestTimeoutMs) });
  const { features } = await response.json();
  if (!Array.isArray(features)) throw new Error('The FAA airport list did not answer as expected');
  return features;
}

export async function fetchFaaAirports(): Promise<FaaAirport[]> {
  const features: Feature[] = [];
  for (let page = await fetchPage(0); page.length > 0; page = await fetchPage(features.length)) features.push(...page);
  return features.map(({ attributes, geometry }) => ({ code: attributes.IDENT, publicUse: attributes.PRIVATEUSE === 0, latitude: geometry.y, longitude: geometry.x }));
}

export function matchFaaAirport(airport: { code: string; latitude: number; longitude: number }, faaAirports: FaaAirport[], takenCodes: Set<string>) {
  const distance = ({ latitude, longitude }: FaaAirport) =>
    KM_PER_DEGREE * Math.hypot(latitude - airport.latitude, (longitude - airport.longitude) * Math.cos((airport.latitude * Math.PI) / 180));

  const sameCode = faaAirports.find((faa) => faa.code === airport.code && distance(faa) <= loadSettings.faaAirports.sameCodeWithinKm);
  if (sameCode) return sameCode;
  return faaAirports.filter((faa) => !takenCodes.has(faa.code) && distance(faa) <= loadSettings.faaAirports.samePlaceWithinKm).sort((a, b) => distance(a) - distance(b))[0];
}
