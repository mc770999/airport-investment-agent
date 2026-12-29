# Flight routes: the new table, and how it compares with the airport API

`npm run load:routes` fills `flight_routes` and refreshes the views `airport_annual_traffic`, `airport_congestion`, `route_annual_totals` and `route_monthly_passengers`.
[Question 1](question-1.md) reads `airport_annual_traffic`, [question 3](question-3.md) reads `route_annual_totals` and [question 4](question-4.md) reads `route_monthly_passengers`.
The command runs only by hand. The airport API is used to check the route file.

## The table

One row for each airport, destination, month, and passenger or cargo plane. The source is the US Department of
Transportation, T-100 Segment, All Carriers. The airports are the 227 US airports with a gate count, about 638,600 rows.

## The comparison, December 2026

Every US airport and month from January 2022 to August 2026, in flights, passengers and seats.

| | Result |
|---|---|
| Airport months in both sources | 51,115 |
| Exactly equal | 51,109 |
| Different | 6, all in August 2026, the newest month |
| Largest difference in passengers | 0.48% (Washington Dulles), then 0.42% (Newark) and 0.30% (Los Angeles) |

**The reason is one airline.** Austrian Airlines flies to Vienna from exactly these six airports: Los Angeles,
Newark, New York JFK, Chicago O'Hare, Washington Dulles and Boston. Its flights, passengers and seats are equal
to all six differences. The route file has its August report, and the API does not have it yet.

**September 2026** is already in the route file, but not in the API. The loader leaves it out, because we
cannot compare it.

**West Palm Beach** has the code PBI in the file and DJT in the API. The totals are the same. The loader
changes PBI to DJT.

## Question 1 gives the same scores

Checked in December 2026, before question 1 moved from `airport_traffic` to the view.

| Airport | From `airport_traffic` | From `airport_annual_traffic` |
|---|---|---|
| New Haven | 85 | 85 |
| Bangor | 70 | 70 |
| Boston | 64 (64.40) | 64 (64.42) |
| Portland | 61 | 61 |
| Providence | 51 | 51 |
| Hartford | 49 | 49 |
| Burlington | 40 | 40 |
| Worcester | 37 | 37 |
| Presque Isle | 26 | 26 |
| Manchester | 25 | 25 |
| Augusta | 1 | 1 |

Boston moves by 0.02 because of the 2,431 Austrian Airlines passengers.

## The allowed difference

| Months | Allowed difference for each airport and month | Why |
|---|---|---|
| All months except the newest | 0% | In December 2026 all of them were equal, so any difference is a mistake or a changed source |
| The newest month | 1% of flights, passengers and seats | Airlines can report late. The largest difference in December 2026 was 0.48% |

The newest month is the newest month of the airport API. The loader prints every difference. When one is larger
than allowed, it names the airport, month, measure and percentage, and saves nothing. It also saves nothing when
one source has an airport or a month that the other does not have. The two numbers are in `scripts/lib/config.ts`.

## Rules

- Sums come from the view. The score stays in `src/server/modules/airports`, because the user can choose the weights.
- The view leaves out cargo planes. At the 11 New England airports, cargo rows hold
  only 1 passenger and 2,138 seats in five years, all in 2023 and 2024. This changes no score.
- The loader replaces the whole table in one transaction, then refreshes the view. If anything fails, the old data stays.
- The airports come from the tables `airports` and `airport_gates`, the same as for `load:traffic`.
