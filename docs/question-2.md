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

**Total score, an estimate: LAX 41 and SNA 37 out of 100, about equal.** The score comes after the real numbers,
and is explained [below](#the-total-score).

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
| Takeoffs per runway | Airline takeoffs in 12 months / runways of at least 5,000 feet | How hard the runways are used. An estimate |

1. The view `airport_congestion` has one row for each airport, with sums over the last 12 months that both the delay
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

The user can ask to compare only some of the measures, and can change the weights of the score, but cannot change a
formula or a scale.

## The total score

The score is from 0 to 100, and higher means more congested. Each measure has a fixed scale and a weight:

| Measure | Weight | No points at | All points at |
|---|---|---|---|
| Late flights | 25% | 15% or less | 30% or more |
| Waiting for takeoff | 25% | 4 min a flight or less | 14 min a flight or more |
| Air traffic delay | 25% | 0 min a flight | 8 min a flight or more |
| Takeoffs per runway | 25% | 0 | 100,000 or more |

Points = the place on the scale (from 0 to 1) x the weight. The score is the sum of the points, rounded once at the end.
**The weights and the scales are our own judgment**, not an industry standard.

| Points | LAX | SNA |
|---|---|---|
| Late flights | 9.3 | 9.2 |
| Waiting for takeoff | 8.4 | 9.2 |
| Air traffic delay | 6.9 | 5.7 |
| Takeoffs per runway | 16.7 | 12.9 |
| **Score** | **41** | **37** |

Scores less than 5 points apart count as **about equal**. The rounded scores are compared, as in question 1.

**Why the real numbers come first.** The four measures are in different units: a share, minutes and takeoffs. To add
them we have to choose scales and weights, and the score depends on that choice. So the answer starts with the
measured numbers and how many of them each airport is worse on, and the score follows as an estimate.

**Your weights.** You can give weights, for example "make waiting 40%". Weights you do not name share the rest in the
same proportion as ours, and the total must be 100. The app remembers them for the rest of the conversation, until you
change them or ask for ours. They are separate from the weights of question 1. The result also shows the score with
our weights.

**Comparing only some measures.** The remembered weights of the compared measures are scaled up to 100 and keep their
proportion. If all of them are 0, our weights are used for these measures and the result says so.

**Weights chosen by the AI.** Only when you ask for it, for example "choose the weights for me". If you have not said
what matters to you, it asks one short question first. It then chooses all four weights and explains the choice. The
app remembers that the AI chose them, so later results also say "chosen by AI". They are a suggestion that you can
change, and another conversation may get different ones.

**No score without all the numbers.** If an airport has no value for a compared measure, it gets no score, and the
result says which number is missing. The real numbers are still shown, and no airport is said to lead on the score.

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
- Takeoffs are airline takeoffs only. Private and military flights are not counted.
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
| Runway length, "about the same", coverage limits, score weights and scales | `src/server/modules/airports/config.ts` |
| The view | `src/server/db/migrations/0005_congestion.sql` |
| The calculation | `src/server/modules/airports/utils.ts`, called by `service.ts` |
| The tools the AI calls | `src/server/agent/tools/compare-congestion.ts`, `set-congestion-weights.ts` |
| Where the weights are remembered | `src/server/agent/state.ts` |
| The table the user sees | `src/server/agent/tools/congestion-table.ts` |
