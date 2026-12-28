# Gap analysis: ideal data, real data, and calculations that narrow the gap

> **Early research, written before the app was built.** [The design document](design.md) describes
> what was built. Main points below that are out of date:
>
> - Many calculations proposed here were not built: passengers per gate, busiest-hour and runway
>   measures, re-weighting a score (there are no weights), yearly surplus against debt, and fares.
> - Unmet demand is estimated one way, from how full each route is. The second method based on the
>   forecast is not used as a comparison.
> - Airport finances and runways are not loaded.

For each question:

1. **Ideal:** the data we would want to answer with full confidence.
2. **Have:** what the public sources give us.
3. **Calculation:** what we can compute to get closer.
4. **Still missing:** what no calculation fixes. The agent must say this in its answer.

Sources are described in [data-sources.md](data-sources.md).

## Summary

| Question | Gap before | Best calculation to narrow it | Gap after | Confidence |
|---|---|---|---|---|
| 1. New England expansion | Large | Busiest-hour passengers per gate, compared with similar airports | Medium | Medium |
| 2. LA vs Santa Ana | Medium | Extra taxi time: average minus quiet-time taxi | Small | Medium to high |
| 3. Anchorage long haul | Very small | Show the share at several distances, passenger and cargo apart | Almost none | High |
| 4. SFO unmet demand | Very large | Estimate it two separate ways and compare | Large | Low to medium |

## Question 1: New England terminal expansion

| Ideal | Have | Calculation that narrows the gap | Still missing |
|---|---|---|---|
| Passengers the terminal can handle per hour | Gate counts (OpenStreetMap) | Boarding passengers per gate, ranked against airports of similar size | Security, check-in and baggage limits |
| Passengers in the terminal in its busiest hour | Hourly scheduled flights (On-Time); seats and % filled (T-100) | Busiest-hour departures x average seats x % filled | Airlines that do not report on-time data |
| The year the terminal becomes full | Forecast to 2055 (TAF) | The year passengers per gate reach the level of the busiest similar airports | The true limit of that terminal |
| Whether more gates would bring more flights | Runways (FAA), flights (T-100) | Takeoffs and landings per long runway, as a pass or warning check | Airline plans |
| Project cost and return | Revenue, costs and debt (CATS) | Yearly surplus compared with yearly debt payments | Project cost, building limits, local approval |
| Certainty in the ranking | Our own score | Re-rank with each weight halved and raised by half | |

**We can say:** which airports have the strongest demand and the most pressure on their gates.
**We cannot say:** that a terminal is full, or that a project will be profitable.

## Question 2: LA vs Santa Ana congestion

| Ideal | Have | Calculation that narrows the gap | Still missing |
|---|---|---|---|
| Time planes spend queuing | Taxi-out minutes (On-Time) | Average taxi-out minus the airport's own quiet-time taxi-out (fastest 10%). LAX is larger, so its planes may taxi further without any queue. | Exact queue position |
| Hourly flights vs hourly runway limit | Hourly scheduled flights (On-Time); runways (FAA) | Busiest-hour flights per long runway; busiest hour vs normal hour | A published runway limit for Santa Ana |
| Delays caused by the airport itself | Delay minutes by cause (On-Time) | Keep air traffic delay; leave out airline, weather and late-aircraft delay | Some weather delay is recorded as air traffic delay |
| Proof that crowding causes the delay | Delay for each flight and hour | Compare delays in busy and quiet hours at the same airport | |
| Every flight | Reporting airlines only | On-Time flights / T-100 flights, shown as coverage beside the answer | Delays of the other airlines |
| Legal limits on flights | Nothing | None | Santa Ana is known for local limits on flights; to be confirmed |

**We can say:** which airport is more congested, by how much, and mostly why.
**We cannot say:** how crowded the terminals, roads or security lines are.

## Question 3: Anchorage long haul

| Ideal | Have | Calculation that narrows the gap | Still missing |
|---|---|---|---|
| Every departure with its distance | Flights and miles for every reported route (T-100) | Direct count | Private and military flights |
| One agreed meaning of "long haul" | None exists | Show the share at 2,500, 3,000 and 3,500 miles | |
| What kind of flight it is | Aircraft setup: passenger or cargo (T-100) | A separate share for each | |
| Where cargo really ends up | Each nonstop leg only | None. State that a refueling stop counts as a departure. | Final destination |

**We can say:** the exact share, for a stated distance and flight type.
**We cannot say:** nothing important is missing.

## Question 4: SFO unmet demand

| Ideal | Have | Calculation that narrows the gap | Still missing |
|---|---|---|---|
| People who searched but did not book | Seats and passengers by route and month (T-100) | **Method A:** estimate passengers turned away from how full each route is, month by month | Airline booking data, which is private |
| Demand without airport limits | Forecast that ignores capacity (TAF) | **Method B:** seats needed for the forecast minus seats today | Past limits may already be built into the forecast |
| A true figure to check against | Nothing | Compare A with B. Close results raise confidence; far apart, widen the range and say so. | Any direct measurement |
| People who used another airport instead | Traffic at Oakland and San Jose (T-100) | Compare growth and % filled at SFO with both | Their reason for choosing |
| People put off by price | Nothing yet; ticket survey is available | Fares on SFO's fullest routes vs similar distances elsewhere | People who never searched |
| What stops airlines adding flights | Taxi time, air traffic delay, runways | The question 2 measures for SFO, in busy and quiet hours | Airline aircraft, crew and business choices |

Method A measures today and Method B measures the future, so compare them for the same year: use the forecast for the current year as well as 2035.

**We can say:** a likely range, which routes are tightest, and whether the airport or the airlines look like the limit.
**We cannot say:** one exact number.

## What this adds to our data

| Calculation | New data to keep |
|---|---|
| Quiet-time taxi-out | Fastest-10% taxi-out for each airport and month |
| Busy vs quiet hours | Flights, taxi-out and delay for each airport, month and **hour of day** |
| Passengers per gate | Gate count for each airport |
| Month-by-month unmet demand | Routes stored by month, not as a yearly total |
| Surplus vs debt | Revenue, costs and debt payments for each airport and year |
| Coverage | None: calculated from data we already keep |

## Do first

Ordered by how much they improve an answer for the work involved:

1. **Extra taxi time and busy vs quiet hours** improve questions 2 and 4, using data we already use.
2. **Monthly routes** improve question 4, using data we already use.
3. **Passengers per gate** improves question 1, but gate counts must be tested first.
4. **Surplus vs debt** improves question 1, but the CATS export must be tested first.
5. **Fares** improve question 4, but add another source. Leave for later.
