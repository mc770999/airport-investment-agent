import { expect, test } from 'vitest';
import { countGates, GATE_MAP } from '../../../scripts/lib/airport-gates';

const airports = [{ id: 1, code: 'AAA', latitude: 40, longitude: -70 }, { id: 2, code: 'BBB', latitude: 40.04, longitude: -70 }, { id: 3, code: 'ORH', latitude: 42, longitude: -71 }, { id: 4, code: 'CCC', latitude: 45, longitude: -71 }];
const gate = (lat: number, ref?: string) => ({ lat, lon: -70, tags: ref ? { ref } : undefined });

test('different gate numbers are counted once, at the nearest airport', () => {
  const rows = countGates([gate(40, '1'), gate(40.001, '1'), gate(40, '2;3'), gate(40.03, 'B1'), gate(40), gate(41, '9')], airports);
  expect(rows).toEqual([
    { airportId: 1, gates: 3, sourceUrl: GATE_MAP }, { airportId: 2, gates: 1, sourceUrl: GATE_MAP },
    { airportId: 3, gates: 6, sourceUrl: expect.stringContaining('Worcester') },
  ]);
});
