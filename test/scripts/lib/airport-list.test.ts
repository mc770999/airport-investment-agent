import { expect, test } from 'vitest';
import { readAirportList } from '../../../scripts/lib/airport-list';

const HEADERS = 'AIRPORT_ID,AIRPORT,DISPLAY_AIRPORT_NAME,DISPLAY_AIRPORT_CITY_NAME_FULL,CITY_MARKET_ID,DISPLAY_CITY_MARKET_NAME_FULL,AIRPORT_STATE_CODE,AIRPORT_STATE_NAME,AIRPORT_COUNTRY_CODE_ISO,AIRPORT_COUNTRY_NAME,LATITUDE,LONGITUDE,AIRPORT_IS_CLOSED,AIRPORT_IS_LATEST';

test('the newest row of each airport is read, with its state and city area', () => {
  const list = readAirportList([
    HEADERS, '10721,BOS,"Old name","Boston, MA",30721,"Boston, MA (Metropolitan Area)",MA,Massachusetts,US,United States,42.3,-71,0,0',
    '10721,BOS,"Logan International","Boston, MA",30721,"Boston, MA (Metropolitan Area)",MA,Massachusetts,US,United States,42.36,-71.01,0,1', '16000,XYZ,"Far, Away","Vienna, Austria",31000,"Vienna, Austria",,,AT,Austria,,,1,1',
  ].join('\r\n'));
  expect(list.airports).toEqual([
    { id: 10721, code: 'BOS', name: 'Logan International', city: 'Boston, MA', cityAreaId: 30721, stateCode: 'MA', countryCode: 'US', latitude: 42.36, longitude: -71.01, closed: false },
    { id: 16000, code: 'XYZ', name: 'Far, Away', city: 'Vienna, Austria', cityAreaId: 31000, stateCode: null, countryCode: 'AT', latitude: null, longitude: null, closed: true },
  ]);
  expect(list.states).toEqual([{ code: 'MA', name: 'Massachusetts' }]);
  expect(list.countries).toHaveLength(2);
});
