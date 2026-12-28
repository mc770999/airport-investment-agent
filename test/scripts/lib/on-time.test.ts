import { expect, test } from 'vitest';
import { summariseFlights } from '../../../scripts/lib/on-time.ts';

const HEADER = '"Year","OriginAirportID","OriginCityName","DestAirportID","CRSDepTime","CRSArrTime","DepDel15","TaxiOut","NASDelay","Cancelled",';
const flight = (origin: number, destination: number, leaves: string, arrives: string, late: string, taxi: string, delay: string, cancelled: string) =>
  `2026,${origin},"Boston, MA",${destination},"${leaves}","${arrives}",${late},${taxi},${delay},${cancelled},`;
const summarise = (lines: string[]) => summariseFlights(Buffer.from([HEADER, ...lines].join('\r\n')), '2026-01-01');

test('late flags, taxi minutes and delays are counted by hour, and cancelled flights only as cancelled', () => {
  const { flights, hours } = summarise([
    flight(1, 2, '0815', '1010', '1.00', '20.00', '7.00', '0.00'),
    flight(1, 2, '0859', '1059', '0.00', '10.00', '', '0.00'),
    flight(1, 2, '0830', '1030', '', '', '', '1.00'),
    '',
  ]);
  const departures = { airport_id: 1, month: '2026-01-01', hour: 8, departures: 2, late_departures: 1, taxi_out_minutes: 30, cancelled: 1, arrivals: 0, air_traffic_delay_minutes: 0 };
  const arrivals = { airport_id: 2, month: '2026-01-01', hour: 10, departures: 0, late_departures: 0, taxi_out_minutes: 0, cancelled: 0, arrivals: 2, air_traffic_delay_minutes: 7 };
  expect(flights).toBe(3);
  expect(hours).toEqual([departures, arrivals]);
});

test('the time 2400 belongs to the hour 0', () => {
  const { hours } = summarise([flight(1, 2, '2400', '2400', '0', '5', '0', '0')]);
  expect(hours.map(({ hour }) => hour)).toEqual([0, 0]);
});

test('the quiet taxi time is the tenth percentile, without cancelled flights', () => {
  const times = [30, 12, 25, 11, 40, 22, 18, 19, 33, 28, 45];
  const { quietTaxi } = summarise([...times.map((time) => flight(1, 2, '0800', '0900', '0', String(time), '0', '0')), flight(1, 2, '0800', '0900', '', '', '', '1.00')]);
  expect(quietTaxi).toEqual([{ airport_id: 1, month: '2026-01-01', minutes: 12 }]);
});

test('a missing column stops the load', () => {
  expect(() => summariseFlights(Buffer.from('"Year","OriginAirportID"\n'), '2026-01-01')).toThrow('TaxiOut');
});
