# Congestion data: two tables and one view

`npm run load:delays` fills `flight_delays`, and `npm run load:runways` fills `runways`. Both refresh the view
`airport_congestion`, and so does `npm run load:routes`. They are for comparing the congestion of any two of the airports
with gates. The app reads the view to answer [question 2](question-2.md).

## The tables

| Table | One row for | Source |
|---|---|---|
| `flight_delays` | airport, destination and month | US Department of Transportation, On-Time Performance, one file a month |
| `runways` | airport and runway | FAA, the public layers `US_Airport` and `Runways` |

`airport_congestion` has one row for each airport, with sums over the last 12 months that both `flight_delays` and
`flight_routes` have. It holds only sums. Percentages, averages and limits belong to the service.

## Definitions

| Column | Meaning |
|---|---|
| `departures` | Flights that left and have a time from gate to takeoff. Cancelled flights are not in it |
| `late_departures` | Departures that left 15 minutes late or more |
| `cancelled` | Cancelled departures |
| `gate_to_takeoff_minutes` | Time from leaving the gate to takeoff. The government file calls this column `TaxiOut` |
| `waiting_minutes` | Minutes from gate to takeoff above the quiet-time value of the airport in that month |
| `arrivals` | Flights into the airport from the destination, not cancelled or diverted |
| `air_traffic_delay_minutes` | Delay of those arrivals that the airline reported as air traffic delay (`NASDelay`) |
| `takeoffs` (view) | All airline takeoffs in `flight_routes`, cargo planes too, because they use the runway. Private and military flights are not in it |
| `passenger_takeoffs` (view) | Takeoffs without cargo planes, to tell how much of them the delay data covers |

**The quiet-time minutes from gate to takeoff** are the 10th percentile over all departures of the airport in that
month. `waiting_minutes` is the minutes from gate to takeoff minus that value, for each departure. One flight can be
below zero, and it is not cut off, so the routes add up to the airport.

**Months.** The loader takes the newest month that both the on-time files and `flight_routes` have, the 11 before
it, and every newer on-time month. So run `load:routes` first.

## Not measured is not zero

- There is no row when no reporting airline flew the route.
- An airport without any measured flight has no rows, and its delay columns in the view are empty.
- `months_with_delay_data` says how many of the 12 months have measured flights.

## Runways

Every runway is kept, with its length. Helipads, water runways and single strips such as `20X` are left out. No
length limit is applied here.

Six airports have another code at the FAA: AZA is IWA, DQL is LHD, HHH is HXD, HIK is HNL, SCE is UNV and USA is JQF.
The loader checks for every airport that the FAA airport is within 3 km of ours. It saves nothing if one is not, or
if an airport has no runway.

## Limits

- Only the reporting airlines, the larger US airlines, are in the on-time files. Foreign airlines, cargo planes and
  small airlines are not.
- Some weather delay is counted as air traffic delay.
- Honolulu is in our airport list under the code HIK, so the flights and delays of HNL are not counted for it.
- Runways that cross cannot all be used at once, so takeoffs per runway does not show the full load of such an airport.
