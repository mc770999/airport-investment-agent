# Question 1: Which airports in New England are strong candidates for terminal expansion?

## What we built

**Answer, data to August 2026:** Portland (80) and New Haven (77) have the highest scores and are about
equal. Boston and Bangor follow with 67.

1. **Compare inside the region only.** An airport needs gate data to be scored; the others are named.
2. **Measure three facts:** growth in boarding passengers, share of seats filled, and boarding
   passengers per gate.
3. **Use recent data.** Growth uses at most five years without COVID, so it starts in September 2022,
   and recent years count more. The other two facts use the last 12 months.
4. **Turn each fact into a place** from 0 to 100: the share of the region's other airports that are lower.
5. **The score is the average of the three places.** Less than 10 points apart is about equal.

Left out on purpose: the FAA forecast, because it is an estimate; airport finances and project cost;
runways; and how full the terminal building is, which nobody publishes. Reasons and tradeoffs are in
[the design document](design.md).

---

# Early research

> Written before the app was built, and replaced by the section above. It judged airports with a
> forecast, a gate check and a finance check. None of these is used today.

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
