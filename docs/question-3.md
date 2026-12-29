# Question 3: What share of the flights leaving Anchorage are long flights?

The question as it was asked: "What percentage of flights out of Anchorage are long haul?" In the app we
say **long flights** and always name the distance. "Long haul" means the same. The same question works for
any of our 227 US airports.

## Why an investor asks

The type of flights decides what an airport has to build. Long flights use larger planes, which need longer
gates, bigger waiting areas and more fuel. Cargo planes need cargo buildings and parking space, not a
passenger terminal. So an airport with few long passenger flights but many long cargo flights needs a
different investment than its total suggests.

## The answer

Months: September 2025 to August 2026. A long flight is 3,000 miles or more.

| Type of flight | Flights | Long flights | Share |
|---|---|---|---|
| **Passenger flights** (the answer) | 40,749 | 1,362 | **3.3%** |
| Cargo flights | 46,529 | 23,830 | 51.2% |
| Passenger and cargo flights | 87,278 | 25,192 | 28.9% |

**Very few passenger flights from Anchorage are long, but half of its cargo flights are.**

## The distance changes the answer a lot

There is no official distance for a long flight. 3,000 miles is our own choice.

| At least | 2,000 miles | 2,500 miles | 3,000 miles | 3,500 miles | 4,000 miles |
|---|---|---|---|---|---|
| Passenger flights | 15.5% | 10.5% | 3.3% | 0.8% | 0.6% |
| Cargo flights | 71.8% | 67.3% | 51.2% | 28.8% | 20.6% |

That is why every result names the distance it used, and also shows the share at 2,500 miles.

## Method

```
share = flights to destinations at or above the limit / all flights of the chosen types × 100
```

1. Take the 12 newest months of `flight_routes`.
2. Give each row one type: **cargo** for a cargo plane, **passenger** for another plane with seats, and
   **without seats** for another plane with no seats.
3. Add up the flights of each route and type in the view `route_annual_totals`.
4. Count the flights at or above the limit. Flights without seats are never counted.

The view has only sums. The distance limit and the percentage are calculated in
`src/server/modules/airports`, because the user can change the rules. If one route has two distances, the view
takes the longer one, so a missing distance never hides a real one.

## The user can change the rules

| Rule | Ours | The user can ask for |
|---|---|---|
| Shortest distance | 3,000 miles | 500 to 9,000 miles, or hours at 500 miles an hour |
| Flights counted | Passenger | Passenger, cargo, or both |

- Changing one rule keeps the other. "Go back to your rules" returns to both of ours.
- The AI never chooses a distance. If the user only says "longer", it shows a few distances as buttons.
- The result shows the user's answer and also ours.
- Passenger, cargo and all flights are always in the table, so cargo is never hidden.
- Code remembers the rules, not the AI. `setLongFlightRules` puts them in the agent's state and
  `longFlightShare` reads them from there, in the same way as the weights of [question 1](question-1.md).

## Assumptions

- A destination's distance is the distance in the data, not the distance actually flown.
- Hours are turned into miles at 500 miles an hour. Wind changes the real flight time.
- Flights marked as passenger flights but with no seats are not passenger flights. At Anchorage there are 427
  of them, and 416 are 3,000 miles or longer, so counting them would change the answer.
- About 280 flights at Anchorage have a distance of 0 or none. They **stay in the total and are never counted
  as long**, and the result says how many were counted. The share can be a little low because of this.

## Limits

- Some flights marked as passenger flights have very few seats, so the passenger share may be a little high.
- It counts flights that left the airport, not arriving flights, passengers or tons of cargo.
- It shows the last 12 months only, not a trend.
- US airports with a known gate count only.

## Tradeoffs

- **One limit in miles, not a list of destinations.** It is simple to explain and to change, but a flight of
  2,999 miles is not long and one of 3,000 miles is.
- **Passenger flights are the default**, because they use the passenger terminal. Cargo is shown next to them.
- **All cargo planes count as cargo**, also those that stop in Anchorage only to refuel. The data does not say why
  a plane stopped.

## Where it is in the code

| Part | File |
|---|---|
| Distances, speed and number of destinations shown | `src/server/modules/airports/config.ts` |
| The view | `src/server/db/migrations/0006_long_flights.sql` |
| The calculation | `src/server/modules/airports/utils.ts`, called by `service.ts` |
| The tools the AI calls | `src/server/agent/tools/long-flight-share.ts`, `set-long-flight-rules.ts` |
| The table the user sees | `src/server/agent/tools/long-flight-table.ts` |
