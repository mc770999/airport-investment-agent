import { expect, test } from 'vitest';
import { matchRunways, type FaaAirport, type FaaRunway } from '../../../scripts/lib/runways';

const faaAirport = (ident: string, latitude: number): FaaAirport => ({ attributes: { GLOBAL_ID: `id-${ident}`, IDENT: ident }, geometry: { x: -80, y: latitude } });
const faaRunway = (ident: string, DESIGNATOR: string, LENGTH: number, DIM_UOM = 'FT'): FaaRunway => ({ attributes: { AIRPORT_ID: `id-${ident}`, DESIGNATOR, LENGTH, WIDTH: 150, DIM_UOM } });
const airport = (code: string, latitude: number) => ({ code, latitude, longitude: -80 });

test('only real runways are kept, of any length', () => {
  const runways = [faaRunway('SNA', '02L/20R', 5700), faaRunway('SNA', '02R/20L', 2886), faaRunway('SNA', '20X', 1000), faaRunway('SNA', 'H1', 50), faaRunway('SNA', '04W/22W', 3000)];
  const { rows, problems } = matchRunways([airport('SNA', 33)], [faaAirport('SNA', 33)], runways);
  expect(problems).toEqual([]);
  expect(rows.map(({ airportCode, name, lengthFeet }) => [airportCode, name, lengthFeet])).toEqual([['SNA', '02L/20R', 5700], ['SNA', '02R/20L', 2886]]);
  expect(rows[0].sourceUrl).toContain('Runways/FeatureServer/0');
});

test('an airport with another FAA code gets the runways of that code', () => {
  const { rows, problems } = matchRunways([airport('SCE', 40)], [faaAirport('UNV', 40)], [faaRunway('UNV', '06/24', 6701)]);
  expect(problems).toEqual([]);
  expect(rows).toMatchObject([{ airportCode: 'SCE', name: '06/24' }]);
});

test('an airport that is missing, far away or without a runway is named', () => {
  const { rows, problems } = matchRunways([airport('AAA', 30), airport('BBB', 30), airport('CCC', 30)], [faaAirport('BBB', 31), faaAirport('CCC', 30)], [faaRunway('CCC', 'H1', 50)]);
  expect(rows).toEqual([]);
  expect(problems).toEqual(['AAA: the FAA has no airport AAA', 'BBB: the FAA airport BBB is 111.0 km away', 'CCC has no runway']);
});

test('a length that is not in feet is refused', () => {
  expect(() => matchRunways([airport('SNA', 33)], [faaAirport('SNA', 33)], [faaRunway('SNA', '02/20', 1700, 'M')])).toThrow('not feet');
});
