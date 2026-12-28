import { expect, test, vi } from 'vitest';
import { findAirports, placeNames } from '@/server/modules/airports/public';
import { findAirportsInput } from '@/server/modules/airports/schemas';

vi.mock('@/server/db', async () => ({
  db: await (await import('../../../database')).createTestDatabase(`
    insert into countries values ('US', 'United States'), ('JP', 'Japan');
    insert into regions values ('New England'), ('Pacific');
    insert into states values ('ME', 'Maine', 'New England'), ('OR', 'Oregon', 'Pacific'), ('CA', 'California', 'Pacific');
    insert into city_areas values (1, 'Portland, ME'), (2, 'Portland, OR'), (3, 'Los Angeles, CA (Metropolitan Area)'), (4, 'Tokyo, Japan');
    insert into airports (id, code, name, city, city_area_id, state_code, country_code, public_use, closed) values
      (1, 'PWM', 'Portland International Jetport', 'Portland, ME', 1, 'ME', 'US', true, false),
      (2, 'PDX', 'Portland International', 'Portland, OR', 2, 'OR', 'US', true, false),
      (3, 'SNA', 'John Wayne Airport-Orange County', 'Santa Ana, CA', 3, 'CA', 'US', true, false),
      (4, 'LAX', 'Los Angeles International', 'Los Angeles, CA', 3, 'CA', 'US', true, false),
      (5, 'HND', 'Tokyo International', 'Tokyo, Japan', 4, null, 'JP', null, false),
      (6, 'OLD', 'Old Field', 'Portland, ME', 1, 'ME', 'US', true, true),
      (7, 'PRV', 'Private Strip', 'Portland, ME', 1, 'ME', 'US', false, false);`),
}));

const codes = async (input: Parameters<typeof findAirports>[0]) => (await findAirports(input)).airports.map(({ code }) => code).sort();

test('airports are found by region, state, city area, country, name and code', async () => {
  expect(await codes({ region: 'New England' })).toEqual(['PWM']);
  expect(await codes({ state: 'CA' })).toEqual(['LAX', 'SNA']);
  expect(await codes({ place: 'los angeles' })).toEqual(['LAX', 'SNA']);
  expect(await codes({ place: 'Japan' })).toEqual(['HND']);
  expect(await codes({ place: 'John Wayne' })).toEqual(['SNA']);
  expect(await codes({ place: 'pdx' })).toEqual(['PDX']);
});

test('a name that fits two cities returns both, and an unknown one returns nothing', async () => {
  expect(await codes({ place: 'Portland' })).toEqual(['PDX', 'PWM']);
  expect(await codes({ place: '%' })).toEqual([]);
  expect(await findAirports({ place: 'Atlantis' })).toMatchObject({ total: 0, searchedFor: 'Atlantis' });
});

test('the AI may choose only regions and states that are in the database', async () => {
  const names = await placeNames();
  expect(names).toEqual({ regions: ['New England', 'Pacific'], states: ['CA', 'ME', 'OR'] });
  const input = findAirportsInput(names);
  expect(input.safeParse({ region: 'New England' }).success).toBe(true);
  for (const wrong of [{}, { region: 'The North' }, { state: 'ZZ' }, { region: 'Pacific', state: 'CA' }]) expect(input.safeParse(wrong).success).toBe(false);
});
