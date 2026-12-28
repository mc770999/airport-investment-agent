import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';

export const GATE_MAP = 'https://www.openstreetmap.org/copyright';
const MAP_API = 'https://overpass-api.de/api/interpreter';
const KM_PER_DEGREE = 111;

const CHECKED_GATES: Record<string, { gates: number; source_url: string }> = {
  ORH: { gates: 6, source_url: 'https://en.wikipedia.org/wiki/Worcester_Regional_Airport' },
};

type Airport = { id: number; code: string; latitude: number; longitude: number };
type Gate = { lat: number; lon: number; tags?: { ref?: string } };

export async function fetchGates(): Promise<Gate[]> {
  const { mapTimeoutSeconds, requestTimeoutMs } = loadSettings.gates;
  const query = `[out:json][timeout:${mapTimeoutSeconds}];area["ISO3166-1"="US"][admin_level=2]->.us;node["aeroway"="gate"](area.us);out;`;
  const response = await fetchAgain(MAP_API, { method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'user-agent': 'airport-gates-loader' }, timeout: requestTimeoutMs, readBody: true });
  const { elements } = await response.json();
  if (!Array.isArray(elements)) throw new Error('The gate map did not answer as expected');
  return elements;
}

function nearestAirport({ lat, lon }: Gate, airports: Airport[]) {
  const distance = ({ latitude, longitude }: Airport) => KM_PER_DEGREE * Math.hypot(lat - latitude, (lon - longitude) * Math.cos((latitude * Math.PI) / 180));
  const nearest = airports.reduce((best, airport) => (distance(airport) < distance(best) ? airport : best));
  return distance(nearest) <= loadSettings.gates.sameAirportWithinKm ? nearest : undefined;
}

export function countGates(gates: Gate[], airports: Airport[]) {
  const numbers = new Map<number, Set<string>>();
  for (const gate of gates.filter(({ tags }) => tags?.ref)) {
    const airport = nearestAirport(gate, airports);
    if (!airport) continue;
    const known = numbers.get(airport.id) ?? new Set();
    for (const number of gate.tags!.ref!.split(/[;,]/).map((part) => part.trim()).filter(Boolean)) known.add(number);
    numbers.set(airport.id, known);
  }
  return airports.flatMap(({ id, code }) => {
    const mapped = numbers.get(id)?.size;
    const counted = CHECKED_GATES[code] ?? (mapped ? { gates: mapped, source_url: GATE_MAP } : undefined);
    return counted ? [{ airport_id: id, ...counted }] : [];
  });
}
