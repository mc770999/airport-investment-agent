# Question 2: Is Los Angeles more congested than Santa Ana?

The question as it was asked: "Compare LA and Santa Ana airport congestion levels". "LA" means LAX and
"Santa Ana" means SNA. The same question works for any two of our US airports.

## Why an investor asks

A congested airport has demand that it cannot serve well. Flights leave late and wait for takeoff. That points
to where new capacity could pay off. It also shows what kind of problem it is, for example too few runways for
the number of flights.

## The answer

Months: September 2025 to August 2026.

| Measure | LAX | SNA | More congested |
|---|---|---|---|
| Late flights | 20.6% | 20.5% | About the same |
| Waiting for takeoff | 7.4 min a flight | 7.7 min a flight | About the same |
| Air traffic delay | 2.2 min a flight | 1.8 min a flight | LAX |
| Takeoffs per runway (estimate) | 66,713 | 51,447 | LAX |

**LAX is more congested on 2 of the 4 measures. On late flights and waiting for takeoff the two are about the
same.** Delay data covers 74% of the passenger flights at LAX and 88% at SNA.

The sums behind it:

| | LAX | SNA |
|---|---|---|
| Waiting minutes / measured departures | 1,383,996 / 188,270 | 344,308 / 44,736 |
| Air traffic delay minutes / arriving flights | 416,653 / 187,980 | 81,744 / 44,679 |
| Takeoffs / runways of at least 5,000 feet | 266,850 / 4 | 51,447 / 1 |

## Method

| Measure | Calculation | What it shows |
|---|---|---|
| Late flights | Departures 15 minutes late or more / measured departures | How often flights leave late |
| Waiting for takeoff | Waiting minutes / measured departures | Extra minutes from gate to takeoff, compared with a quiet time at the same airport |
| Air traffic delay | Air traffic delay minutes / arriving flights | Delay the airline put down to air traffic |
| Takeoffs per runway | Takeoffs in 12 months / runways of at least 5,000 feet | How hard the runways are used. An estimate |

1. The view `q2_congestion` has one row for each airport, with sums over the last 12 months that both the delay
   data and the routes have. See [Congestion data](congestion-data.md).
2. The service divides the sums and compares the two airports, one measure at a time.
3. A difference below 10% of the larger number is **about the same**. Exactly 10% is a difference.
4. Code writes the conclusion: which airport is worse on how many of the compared measures. If each airport is
   worse on something, it says that it is mixed.

**Missing is not zero.** An airport without delay data, such as New Haven (HVN), shows "Not measured" for the three
delay measures, and only takeoffs per runway is compared. An airport without a runway of at least 5,000 feet shows
"No data" for takeoffs per runway.

**Coverage** is the measured departures divided by the passenger takeoffs, never more than 100%. Below 50% the
result warns that the delay numbers may not stand for the whole airport. A note also says when delay data is there
for fewer than 12 months.

The user can ask to compare only some of the measures, but cannot change a formula.

## Why no weights and no total score

The four measures are in different units: a share, minutes and takeoffs. To add them into one score we would have
to choose scales and weights, and the answer would depend on that choice more than on the airports. Showing each
measure by itself lets the user see where the two differ, and judge what matters for the investment.

## Why a materialized view

The delay and route tables have one row for each airport, destination and month. Adding them up for every question
would repeat the same work. The data changes only when a loader runs, and each loader refreshes the view. The view
holds only sums, so the limits and formulas stay in the service and can change without reloading data.

## Assumptions

- Runways shorter than 5,000 feet are too short for most airline flights and are not counted. This is our own number.
- Below 10% difference counts as about the same. This is our own number.
- A quiet time is what the fastest 10% of flights needed from gate to takeoff, at the same airport and month.
  This is our own number.
- A late flight left the gate 15 minutes late or more.

## Limits

- Delay data comes only from the reporting airlines, the larger US airlines. Foreign, cargo and small airlines
  are not in it.
- Some delay from bad weather is counted as air traffic delay.
- Runways that cross cannot all be used at once, so airports with many runways look less busy than they are.
- Airports can differ very much in size, and takeoffs per runway mostly shows size.
- Waiting for takeoff is compared with a quiet time at the same airport, so an airport that is slow all day looks
  better than it is.
- It cannot see crowding inside the terminal or at security, and it shows the last 12 months only, not a trend.

## Sources

Delays: US Department of Transportation, On-Time Performance. Flights: US Department of Transportation, T-100
Segment. Runways: Federal Aviation Administration (FAA).

## Where it is in the code

| Part | File |
|---|---|
| Runway length, "about the same" and coverage limits | `src/server/modules/airports/config.ts` |
| The view | `src/server/db/migrations/0005_congestion.sql` |
| The calculation | `src/server/modules/airports/utils.ts`, called by `service.ts` |
| The tool the AI calls | `src/server/agent/tools/compare-congestion.ts` |
| The table the user sees | `src/server/agent/tools/congestion-table.ts` |
