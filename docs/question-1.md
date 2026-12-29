# Question 1: Which airports in New England are strong candidates for terminal expansion?

## The answer

Data to August 2026. The score goes from 0 to 100.

| Airport | Passengers per gate (40) | Growth a year (25) | Seats filled (20) | Last 12 months (15) | Score |
|---|---|---|---|---|---|
| New Haven (HVN) | 242,009 = 40.0 | +15.2% = 25.0 | 77.8% = 14.2 | +1.2% = 6.2 | **85** |
| Bangor (BGR) | 68,232 = 13.6 | +11.4% = 25.0 | 80.1% = 16.1 | +13.8% = 15.0 | **70** |
| Boston (BOS) | 190,773 = 38.2 | +2.5% = 6.3 | 81.0% = 16.8 | -1.9% = 3.1 | **64** |
| Portland (PWM) | 116,452 = 23.3 | +6.1% = 15.3 | 81.7% = 17.3 | -0.1% = 4.9 | **61** |
| Providence (PVD) | 85,532 = 17.1 | +7.0% = 17.6 | 78.1% = 14.5 | -2.8% = 2.2 | **51** |
| Hartford (BDL) | 144,946 = 29.0 | +1.0% = 2.5 | 81.5% = 17.2 | -4.5% = 0.5 | **49** |
| Burlington (BTV) | 69,775 = 14.0 | +2.9% = 7.2 | 80.9% = 16.7 | -2.5% = 2.5 | **40** |
| Worcester (ORH) | 19,328 = 3.9 | +3.5% = 8.8 | 71.9% = 9.5 | +9.5% = 14.5 | **37** |
| Presque Isle (PQI) | 21,439 = 4.3 | +6.1% = 15.3 | 43.3% = 0.0 | +1.1% = 6.1 | **26** |
| Manchester (MHT) | 46,946 = 9.4 | +0.2% = 0.5 | 75.1% = 12.1 | -2.1% = 2.9 | **25** |
| Augusta (AUG) | 4,057 = 0.8 | -9.6% = 0.0 | 39.1% = 0.0 | -13.5% = 0.0 | **1** |

**New Haven is the strongest candidate, but check its gates first.** We count 3. With 5 gates its score
would be 74, and with 6 it would be 70, the same as Bangor.

## Real numbers and estimates

The result shows both, and says which is which.

| Figure | Kind | Why |
|---|---|---|
| Passengers and seats | Real number | Official data |
| Growth, seats filled, last 12 months | Real number | Calculated only from official data |
| Gates, passengers per gate | Estimate | Volunteers count most of the gates |
| Score | Estimate | We chose the weights and the scales |

**First place depends on the gate counts.** If the user sets passengers per gate to 0%, the other three facts share
the 100 points, and Bangor leads with 93. New Haven gets 76.

## How an airport gets its score

Four facts, each on a fixed scale. Halfway along the scale gives half of the points.

| Fact | Weight | No points at | All points from | Why it counts |
|---|---|---|---|---|
| Passengers per gate | 40% | 0 | 200,000 a year | Busy gates are the most direct public sign that a terminal needs more room |
| Growth a year | 25% | 0% | 10% | An expansion takes years, so steady growth matters more than one good year |
| Seats filled | 20% | 60% | 85% | When planes are full, more passengers need more flights, and those need gates |
| Last 12 months | 15% | -5% | +10% | Shows if the growth is still going on. One year can be unusual, so it counts least |

```
points = (figure - no points at) / (all points from - no points at) × weight, never below 0 or above the weight
score  = the four parts added up, rounded
```

**Example: Boston**

| Fact | Calculation | Points |
|---|---|---|
| Passengers per gate | 20,984,982 / 110 gates = 190,773. 190,773 / 200,000 × 40 | 38.2 |
| Growth a year | 19,474,948 to 20,984,982 in 3 years = 2.5% a year. 2.5 / 10 × 25 | 6.3 |
| Seats filled | 81.0%. (81.0 - 60) / (85 - 60) × 20 | 16.8 |
| Last 12 months | -1.9%. (-1.9 + 5) / (10 + 5) × 15 | 3.1 |
| **Score** | | **64** |

**The years.** We compare four 12-month years: September 2022 to August 2023, up to September 2025 to
August 2026. Earlier years are left out because of COVID. Growth a year is the compound growth from the
first of them to the last. Every year counts the same in it, because the last 12 months already have
their own weight. When newer months are loaded, all four years move forward.

## The user can choose the weights

Our weights are the default. In the chat a user can ask, for example, "make growth 50%".

- Weights that the user does not name share the rest in the same proportion as ours. With growth at 50%,
  passengers per gate gets 26.7%, seats filled 13.3% and the last 12 months 10%.
- Four weights must add up to 100. Other totals are refused, and the AI asks again.
- The AI never chooses a weight. If the user gives no number, it shows a few percentages as buttons, with a
  field for another one.
- The result shows the weights it used, and our score in its own column.
- Code remembers the weights, not the AI. The tool `setWeights` returns them, and `prepareStep` puts them in
  the agent's state (the AI SDK's `runtimeContext`). `rankCandidates` gets them from there and has no weights
  input. The state lives during one answer. The next answer reads the last weights from the conversation.

The scales are fixed. Changing both at once would make it hard to see why a score moved.

## Where the app explains a score

- **"Why?" next to each airport:** the real numbers first, then the estimates, with the points and the scale of each part.
- **"How the score works" under the table:** the weights that were used.
- **The page "How it works":** the table of weights and scales, and why each fact counts.

All three read the same settings as the calculation, so they cannot say something different from it.

## Data

| Data | Source | How we get it |
|---|---|---|
| Passengers and seats by month | US Department of Transportation, [T-100 by airport](https://data.bts.gov/d/r495-tyji) | One API request, saved in one table. `npm run load:traffic` loads five years. Every Monday, Vercel loads only from two months before the last saved month until now |
| Airports, cities and states | US Department of Transportation, [Master Coordinate table](https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FLL&QO_fu146_anzr=N8vn6v10%20f722146%20gnoyrf) | Saved in `airports`, `states` and `regions`: `npm run load:airports` |
| Gates | OpenStreetMap, and Wikipedia for Worcester, counted in December 2026 | Saved in `airport_gates`, with the source of each count: `npm run load:gates` |

**Which airports are scored:** the open airports of one US region that have a gate count. The region is an input of
`rankCandidates`, from the 9 Census divisions. Their names and states come from the tables `regions` and `states`. New England has 11 such airports, and the US has 227. The scales are
the same everywhere, so scores from two regions can be compared.

**Why the weekly job reads two saved months again:** airlines can report late, so a saved month can still change.
A correction to an older month needs `npm run load:traffic`.

**Airports without the newest month.** `load:traffic` saves the others and names the missing ones. If more than 10%
are missing, the month is not fully published yet, so it saves nothing. An airport with a missing month has no score.
`load:gates` prints every count that changed, because one gate more or less changes the score of a small airport a lot.

We save the traffic because the API often answers "unavailable", and new months come only once a month.
If the request fails, or an airport does not have the newest month yet, nothing is saved and the old data stays.

**The next way to load it.** `npm run load:routes` saves the traffic of each route in `flight_routes`, from the
T-100 route file, and compares it with the API above. The view `airport_annual_traffic` then has the four years of each
airport ready. It covers the same 227 airports and gives New England the same scores, but the app does not read it yet: the allowed
difference between the two sources is not decided. See [Flight routes](flight-routes.md).

## The API columns: what we keep and what we leave out

The [traffic API](https://data.bts.gov/d/r495-tyji) has 50 columns, and one row for each airport and month.
We keep 4. Checked in December 2026 on 528 rows: 11 airports, 48 months.

**Keep: used in the score today**

| Column | What it is | Used for |
|---|---|---|
| `origin_airport_code` | Airport code, such as BOS | Matching the row to an airport |
| `reporting_month` | The month | Building the four years |
| `total_passengers` | Passengers who left from the airport | Passengers per gate, growth, seats filled, last 12 months |
| `total_seats` | Seats on those flights | Seats filled |

**Useful, but not used yet**

| Column | What it could show | Example, September 2025 to August 2026 |
|---|---|---|
| `outbound_international_1` | International passengers. Their flights often need passport control and more room | Boston 22%, every other airport 1.3% or less |
| `total_departures` | More flights, or bigger planes? Read it with care, because it also counts cargo flights | New Haven: 60% more flights than three years before |

The columns we already keep can also show the **busiest month**, with no new data. A terminal must handle its
busiest days, not only the average one. Portland's busiest month has 56% more passengers than its average
month, and Boston's has 17% more. This is not in the score or in "Why?" yet.

**Not relevant for this question**

| Columns | Why we leave them out |
|---|---|
| `total_load_factor` | Passengers / seats for one month. We calculate it for the whole year from the two columns we keep |
| `total_passengers_flight`, `total_seats_flight` | Passengers and seats divided by flights, so they add nothing new, and cargo flights pull them down |
| `total_distance_flight_sm`, `total_distance_passenger` | Average distance. It does not show if a terminal is too small |
| `total_payload_lbs`, `total_freight_lbs`, `total_mail_lbs` | Weight and cargo, which do not use the passenger terminal |
| `domestic_departures`, `domestic_passengers`, `domestic_seats`, `domestic_load_factor`, `domestic_passengers_flight`, `domestic_seats_flight`, `domestic_distance_flight`, `domestic_distance_passenger`, `domestic_payload_lbs`, `domestic_freight_lbs`, `domestic_mail_lbs` | The same figures for domestic flights only. Total = domestic + outbound international, so they add nothing new |
| `outbound_international`, `outbound_international_seats`, `outbound_international_load`, `outbound_international_2`, `outbound_international_seats_1`, `outbound_international_3`, `outbound_international_4`, `outbound_international_payload`, `outbound_international_freight`, `outbound_international_mail` | Flights, seats, averages, distance and cargo of outbound international flights. The passengers are enough |
| `inbound_international`, `inbound_international_1`, `inbound_international_seats`, `inbound_international_load`, `inbound_international_2`, `inbound_international_seats_1`, `inbound_international_distance`, `inbound_international_distance_1`, `inbound_international_payload`, `inbound_international_freight`, `inbound_international_mail` | Arriving international flights. They are not part of the totals, and there is no such column for domestic arrivals, so we count only departures |
| `origin_airport_id`, `year`, `origin_city_name`, `origin_airport_name` | A second code, the year that is already in the month, and names we have in `airports` |

## Tradeoffs

- **Weights and scales are our judgment.** No public source sets them. That is why the user can change the
  weights, and why every result says so.
- **A fixed scale, not a place in a ranking.** Before, we ranked the airports on each fact and averaged the
  places. That saw who was ahead but not by how much: Portland fills 81.7% of its seats and Hartford 81.5%,
  and that small gap gave Portland 10 more points out of 100 for that fact.
- **Small airports depend on their gate count.** With 5 gates or fewer, the result also shows the score
  with 2 more gates.
- **US only.** Gate counts outside New England come from the same volunteers, but we did not check them one by one.
- **Left out:** New England airports without a known gate count (the largest are Nantucket, Portsmouth and Martha's
  Vineyard), FAA forecasts because they are estimates, airport finances, project cost, runways, and how
  full the terminal building is, which nobody publishes.

## Where it is in the code

| Part | File |
|---|---|
| Weights, scales and years | `src/server/modules/airports/config.ts` |
| The calculation | `src/server/modules/airports/utils.ts`, called by `service.ts` |
| The tool the AI calls | `src/server/agent/tools/rank-candidates.ts` |
| The table the user sees, and "Why?" for each score | `src/server/agent/tools/candidates-table.ts` |

---

# Early research

> Written before the app was built, and replaced by everything above. It judged airports with a forecast, a
> gate check and a finance check. None of these is used today.

Everything we know so far. Research as of 2026-12-28.
Points marked **Proposed** still need a decision. Points marked **Not tested** still need checking.

## 1. Where we stand

| Check | Result so far |
|---|---|
| Is there demand? | **Boston, Burlington and Bangor** beat similar US airports on both growth and seats filled |
| Are the gates the problem? | Checked for two airports only. Providence has plenty of free gates. Boston looks full early in the morning, but not in the daytime. |
| Can the airport support a project? | Not tested |

**We cannot name a strong candidate yet.** No airport has been through all three checks.

## 2. What the question means

| Term | Our meaning |
|---|---|
| New England | CT, ME, MA, NH, RI, VT |
| Terminal expansion | The passenger building, gates, baggage areas and access roads. Not runways, and not aircraft parking away from the gates. |
| Strong candidate | There is demand, the gates are the problem, and the airport can support a project |
| Which airports | At least 250,000 boarding passengers a year (**Proposed**) |

**Why runways are separate.** The FAA treats terminals and runways as different kinds of project. We check runways only to ask: would a bigger terminal actually bring more flights?

**Gate, runway, route.** A gate is where a plane parks. A runway is where it takes off and lands. A route is a connection between two cities. One gate serves many routes, and all gates share the same few runways.

## 3. The questions under it

| # | Question | Calculation | Can we answer? |
|---|---|---|---|
| 1 | Which airports count? | State and minimum size | Yes |
| 2 | Will more passengers come? | Yearly growth, 2025 to 2035 | Yes |
| 3 | How many more? | 2035 passengers - 2025 passengers | Yes |
| 4 | Is it growing now? | Last 12 months vs the 12 before | Yes |
| 5 | Are the planes full? | Passengers / seats | Yes |
| 6 | Are the gates full in the daytime? | Planes at the airport / gates, by hour | Mostly, for the whole airport |
| 7 | When will the gates be full? | Grow today's gate use with the forecast | Estimate only |
| 8 | Do the runways have room? | Busiest-hour movements vs the runway limit | Partly |
| 9 | Can the airport support a project? | Revenue vs costs and debt | Probably; not tested |
| 10 | Will the project be profitable? | Needs project cost and private plans | **No** |

## 4. How we decide (**Proposed**)

**Step 1: is it good?** Compare each airport with US airports of similar size.

| Check | Passes if |
|---|---|
| Demand | Growth **and** seats filled are above the middle of similar airports |
| Gates | Gates are heavily used **in the daytime**, and the runways have room |
| Finances | Revenue covers costs and debt |

| Result | Meaning |
|---|---|
| **Strong** | Passes all three |
| **Possible** | Has demand, but fails or lacks data on another check |
| **Weak** | No clear demand |

**Step 2: which is best?** Rank only the New England airports. Other US airports are used only to know what is normal. The rest of the world is not used.

**Why both steps?** A ranking always has a winner, even if every airport is weak. A pass or fail alone does not show where to look first.

**Reading gates and runways together**

| Gates | Runways | Meaning |
|---|---|---|
| Full | Have room | A bigger terminal could help |
| Full | Full | The terminal alone will not add many flights |
| Have room | Full | A runway problem, not a terminal one |
| Have room | Have room | No need now; check future growth |

The cutoffs are our own choice, not an industry standard. The agent must show them.

## 5. What the data shows

### Demand

Traffic is Sep 2025 to Aug 2026. Growth is the FAA forecast, 2025 to 2035.

| Airport | Size group | Boarding passengers | Growth a year | Added by 2035 | Last 12 months | Seats filled |
|---|---|--:|--:|--:|--:|--:|
| Boston (BOS) | Large | 20,984,982 | 2.38% | 5,612,088 | -1.9% | 81.0% |
| Hartford, Bradley (BDL) | Medium | 3,188,819 | 1.47% | 523,236 | -4.5% | 81.5% |
| Providence (PVD) | Small | 2,052,778 | 1.54% | 348,264 | -2.8% | 78.1% |
| Portland (PWM) | Small | 1,280,974 | 1.98% | 278,078 | -0.1% | 81.7% |
| New Haven (HVN) | Small | 726,028 | 1.77% | 138,599 | +1.2% | 77.8% |
| Burlington (BTV) | Small | 697,750 | 2.09% | 163,754 | -2.5% | 80.9% |
| Manchester (MHT) | Small | 657,243 | 1.58% | 114,449 | -2.1% | 75.1% |
| Bangor (BGR) | Non-hub | 477,626 | 2.18% | 103,055 | +13.8% | 80.1% |

**What is normal:** the middle value (median) for US airports in the same size group, with 250,000+ passengers. Size groups follow the FAA's hub definitions, applied to our traffic figures.

| Size group | Airports | Growth a year | Last 12 months | Seats filled |
|---|--:|--:|--:|--:|
| Large | 30 | 2.17% | -1.84% | 80.0% |
| Medium | 36 | 1.97% | -0.61% | 76.0% |
| Small | 81 | 2.00% | +0.74% | 78.3% |
| Non-hub | 37 | 1.82% | +0.99% | 78.5% |

**Demand check**

| Airport | Growth above normal? | Seats filled above normal? | Demand |
|---|---|---|---|
| Boston | Yes | Yes | **Pass** |
| Burlington | Yes | Yes | **Pass** |
| Bangor | Yes | Yes | **Pass** |
| Portland | No, by 0.02 points | Yes | Mixed, very close |
| Hartford | No | Yes | Mixed |
| Providence | No | No, by 0.2 points | Fail, partly close |
| New Haven | No | No | Fail |
| Manchester | No | No | Fail |

- **Boston** would add about 5.6 million passengers, more than three times the other seven together.
- **Bangor** is growing fastest now, but from a small base.
- **Six of the eight** lost passengers in the last 12 months, so recent traffic does not yet support the forecast.
- **Portland and Providence** are close to the line, so a small data update could change their result.

### Gates

Measured from real plane movements in July 2026. Checked for two New England airports, with SFO for comparison.

| | Boston | Providence | SFO |
|---|--:|--:|--:|
| Gates (OpenStreetMap) | 110 | 24 | 109 |
| Typical daytime stop | 66 min | 52 min | 63 min |
| Most planes there at once, typical day | 83 | 7 | 56 |
| Gates in use at that moment | 75% | 29% | 51% |
| Same, adjusted for missing airlines (rough) | about 97% | about 40% | about 60% |
| Most planes on short stops (under 4 hours) at once | 34 | 5 | 38 |
| Share of flights the data covers (rough) | 78% | 73% | 86% |

- **Boston:** its peak is around 6:00, when planes parked overnight are still there. Planes on short stops fill far fewer gates. Boston may need overnight aircraft parking, which is **not** terminal expansion.
- **Providence:** no sign of a gate shortage.
- **The other six:** not checked.

### Runways

| Airport | Runways of 5,000+ ft | Takeoffs and landings per long runway a year | Middle of similar airports |
|---|--:|--:|--:|
| Boston | 5 | 76,279 | 98,597 |
| Hartford | 2 | 30,284 | 36,907 |
| Providence | 2 | 21,824 | 13,468 |
| Portland | 2 | 14,934 | 13,468 |
| New Haven | 1 | 11,288 | 13,468 |
| Burlington | 1 | 20,204 | 13,468 |
| Manchester | 2 | 10,420 | 13,468 |
| Bangor | 1 | 13,498 | 7,242 |

These count airline and cargo flights only, not private or military ones. Boston has about 73 movements in a busy hour (adjusted, rough) against an FAA figure of 118 to 126 in good weather. That figure is from around 2000, so it must be checked against the 2019 profile. Some runways cross and cannot always be used together.

## 6. Data: ideal, real, and how we narrow the gap

| Ideal | What we have | Calculation that helps | Still missing |
|---|---|---|---|
| Passengers the terminal can handle | Gate counts | Share of gates in use, by hour | Security, check-in and baggage limits |
| Which gate each flight used | Tail number, gate arrival and departure times | Count planes at the airport at each moment | Exact gate or terminal |
| All flights | Large US airlines only | Adjust by the share of flights covered | Foreign and some smaller airlines |
| Year the terminal is full | Forecast to 2055 | Grow gate use with the forecast | True limit of the terminal |
| Hourly runway limit | Runway count and length | Compare with similar airports | A limit for smaller airports |
| Project cost and return | Revenue, costs and debt | Surplus vs debt payments | Project cost, building limits, approvals |

**By terminal:** no public source we found says which terminal a flight used. The data does name the airline, so an airline-to-terminal list could be made by hand from airport websites, if an airport looks full.

## 7. Sources

| Source | Used for | Access | Status |
|---|---|---|---|
| BTS T-100 by airport | Passengers, seats, flights | Live API | Works |
| BTS T-100 by route | State of each airport; share of flights covered | Download | Works |
| FAA Terminal Area Forecast | Growth to 2035 | Yearly file | Works |
| BTS On-Time Performance | Time at gate, planes by hour | Monthly file, about 30 MB | Works; no New Haven data in the four months checked |
| FAA runways | Runway count and length | Live API | Works; rate limited once |
| OpenStreetMap | Gate counts | Live API | Boston and Providence only; volunteer data |
| FAA CATS | Revenue, costs, debt | CSV export, per region and year | **Not tested** |

More detail: [data-sources.md](data-sources.md) and [gap-analysis.md](gap-analysis.md).

## 8. Tools for the agent (**Proposed**, not built)

Code calculates the numbers. The AI chooses the tool and explains the result.

| Tool | Answers | Input | Output |
|---|---|---|---|
| `findAirports` | Which airports count? | Region or states, minimum size | Airports with yearly passengers |
| `checkDemand` | Will more passengers come? | Airports | Growth, added passengers, last 12 months, seats filled, normal values, pass or fail |
| `checkGates` | Are the gates the problem? | Airports | Gates, daytime and overnight use, runway room, pass, fail or no data |
| `checkFinances` | Can it support a project? | Airports | Revenue, costs, debt, pass, fail or no data |
| `rankCandidates` | Which are strongest? | Region or airports, ranking choice | Strong, possible or weak; ranking; reasons |

For the main question the AI calls only `rankCandidates`, which runs every check, so none is skipped. The other tools are for follow-ups such as "Why is Boston first?".

Every tool also returns its sources, dates, assumptions and missing data. Missing data is never a pass or a fail.

**Saving data:** not decided yet. The forecast and plane times come as files, so they cannot practically be downloaded for each question.

## 9. What the agent must say

- **Assumptions:** the six states, the minimum size, that runways are not part of the project, and the cutoffs.
- **Uncertainty:** gate counts come from volunteers; plane times miss some airlines; an airport close to a cutoff could change result.
- **Missing data:** for example, "New Haven: not enough data to check the gates".
- **Out of scope:** project cost, profit, and whether security or baggage areas are full. The result is a first screening, not a predicted return.

**Do not say:** that a terminal is full, that a project will be profitable, or that terminals are easier to build than runways. We found no source for that last claim. For runways alone, a 2003 government study found about 10 years from planning to completion (median).

## 10. Decisions needed

| Decision | Options | Suggestion |
|---|---|---|
| How to rank | Most added passengers, or fastest growth for its size | Most added passengers, with fast-growing small airports shown separately |
| Minimum size | 250,000 a year, or lower | 250,000 |
| Close results | Fixed cutoff, or a "close" band | A "close" band, because Portland misses by only 0.02 points |
| "Heavily used" gates | A fixed share in use in the daytime | Set after more airports are measured |

## 11. Still to check

1. Gate counts for the other six airports. A first attempt failed because of an error in the test script, not the source.
2. Daytime gate use for every airport, over more than one month. July is usually busy.
3. The CATS export.
4. Boston's runway limit in the FAA's 2019 profile.
5. Why six airports lost passengers in the last 12 months.

## 12. References

- [FAA terminal grant notice, with the definition of terminal development](https://www.faa.gov/newsroom/FY26-ATP-NOFO-8DEC2025)
- [FAA grant handbook, airside and terminal definitions](https://www.faa.gov/airports/aip/aip_handbook/appendix)
- [FAA forecast method](https://taf.faa.gov/Downloads/FinalForecastProcessfor2024TAF.pdf) and [definitions, including hub sizes](https://taf.faa.gov/Downloads/Glossaryfor2025TAF.pdf)
- [CATS public guide](https://cats.airports.faa.gov/PublicUserGuide.pdf)
- [Boston runway capacity profile, 2019](https://www.faa.gov/sites/faa.gov/files/airports/planning_capacity/profiles/BOS-Airport-Capacity-Profile-2019.pdf) (not opened yet)
- [GAO study of runway projects, 2003](https://www.govinfo.gov/content/pkg/GAOREPORTS-GAO-03-164/html/GAOREPORTS-GAO-03-164.htm)
