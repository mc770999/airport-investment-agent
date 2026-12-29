# Question 4: What is the unmet flight demand in SFO airport and why?

The same question works for any of our US airports.

## Why an investor asks

If more people want to fly from an airport than it can carry, new capacity can pay off. Nobody records who
wanted to fly and could not, so this is an estimate. The answer gives real numbers first, then the estimate,
then clues about why.

## The answer

Months: September 2025 to August 2026.

**Real numbers**

- SFO had 26,056,815 passengers and filled **81.8%** of its seats. The fullest month was June 2026, at 87.0%.
- **42.1%** of its passengers flew on a route in a month when 85% or more of the seats were filled.
- The fullest large route was Newark: 873,506 passengers, 90.2% of seats filled, 85% or more in all 12 months.

**Estimate, a rough model result**

About **840,000 to 3,900,000 passengers a year** did not get a seat on their first-choice flight. That is
**3.2% to 15.1%** of passengers. It depends on our assumption, so the real number can be lower or higher. We assume
that many of them took another flight. **Do not read them as lost passengers.**

At a typical large airport it is about 2.5% to 12.4%, so SFO is higher than typical.

**Clues why (not proof)**

- **Full routes.** The largest estimates are on New York (JFK), Newark, Chicago (ORD), Los Angeles and
  Dallas/Fort Worth. All but Los Angeles are very full in most months.
- **Congestion.** 25.3% of departures were late (typical 20.2%), waiting for takeoff was 9.4 minutes a flight
  (typical 7.0) and air traffic delay 10.6 minutes (typical 2.5). Delay data covers 78% of the passenger flights.
- **Runway closure.** Runway 1R was closed from March 30 to September 29, 2026, so part of the pressure may be
  temporary.
- **Nearby airports have free seats.** Oakland (11 miles) filled 74.2% of its seats and San Jose (30 miles) 73.0%.

## Method

1. Take passenger flights with seats from the 12 newest months of `flight_routes`. Leave out a route's month
   with fewer than 20 flights.
2. **Seats filled** = passengers / seats, for the airport, each month and each route. A large route has 100,000
   passengers a year or more.
3. **Very full share** = passengers in route months with 85% or more of the seats filled / all passengers.
4. **Estimate**, for each route and month:
   - Take demand on one flight as normally distributed around its average, with a spread (standard deviation) of
     20% of the average (low) or 35% (high).
   - Find the average demand that gives the measured fill, when a flight cannot carry more than its seats.
   - Passengers without a seat = (that average demand - the fill) x seats. A fill above 95% counts as 95%.
   - Add up all route months. The text rounds to 2 significant digits.
5. **Compare:** the same shares for the other airports with 10 million passengers a year or more, as a median.
   A difference below 10% of the larger share is about the same. The high shares are compared.
6. **Clues**, by fixed rules:
   - the 5 routes with the largest estimates, and in how many months each is very full ("most" is more than half);
   - late flights, waiting and air traffic delay from [question 2](question-2.md), each next to the median of the
     airports that have delay data (below 10% difference is about the same);
   - a known runway closure in these months (only SFO);
   - our airports within 50 miles in a straight line with 250,000 passengers a year or more.

There is no score and there are no weights.

The view `route_monthly_passengers` holds the flights of step 1. The route limit of 20 flights and all other limits stay
in the code. For the comparison, the database first groups each large airport's route months by their fill in
whole percent, so only about 30 airports x 50 groups are read. Measured on this data, the grouping changes an
airport's estimate by at most 0.14% of the estimate, and the median by at most 0.13%.

## The user can change one rule

The user can change what counts as very full, from 70% to 95% (whole percents). The app remembers it for the
conversation, "use your limit" goes back to 85%, and the result shows our share next to the user's. The AI never
chooses the limit. The limit also decides which routes are "full in most months". **It does not change the
estimate.**

## Assumptions

All of these are our own choice:

- The spread of 20% to 35%. It changes the estimate the most.
- The 95% cap, so a nearly full route does not give extreme numbers.
- Leaving out route months with fewer than 20 flights.
- Very full at 85%, a large route at 100,000 passengers, a large airport at 10 million, nearby at 50 miles and
  250,000 passengers.

## Limits

- The estimate is a rough model result that depends on our assumption. The real number can be lower or higher, and
  it cannot be checked directly.
- It does not see high prices, routes that do not exist, or airline limits such as crews and planes.
- A clue shows what happened at the same time. It is not proof of a cause.
- Delay data comes only from the larger US airlines.
- The runway closure is a fixed entry in the code, for SFO only. Other closures and new rules for landing are not
  known to the app.
- It shows the last 12 months only, and counts passengers leaving the airport.
- An airport with no route month of 20 flights cannot be estimated. That is not the same as zero.

## Sources

Flights, passengers and seats: US Department of Transportation, T-100 Segment. Delays: US Department of
Transportation, On-Time Performance. Runway closure dates (news reports, which cite the airport):
[start, SFist](https://sfist.com/2026/03/30/six-month-runway-closure-at-sfo-may-cause-some-delays) and
[end, CBS News](https://www.cbsnews.com/sanfrancisco/news/sfo-expects-fewer-potential-delays-runway-improvement-closure-ends/).

## Where it is in the code

| Part | File |
|---|---|
| All limits and our choices | `src/server/modules/airports/config.ts` |
| The runway closure | `src/server/modules/airports/constants.ts` |
| The view | `src/server/db/migrations/0008_unmet_demand.sql` |
| The calculation | `src/server/modules/airports/utils.ts`, called by `service.ts` |
| The tools the AI calls | `src/server/agent/tools/unmet-demand.ts`, `set-very-full-limit.ts` |
| Where the limit is remembered | `src/server/agent/state.ts` |
| The table the user sees | `src/server/agent/tools/unmet-demand-table.ts` |
