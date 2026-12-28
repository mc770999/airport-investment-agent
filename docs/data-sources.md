# From question to data

> **Early research, written before the app was built.** [The design document](design.md) describes
> what was built. Main points below that are out of date:
>
> - The early SFO estimate (about 1.2 to 4.7 million passengers a year, from yearly averages) has been
>   replaced: the app now works it out route by route and month by month. Do not quote the old figure.
> - No source is called during a chat. All data is loaded into the database first, and there is no
>   fallback from a live call to a saved file.
> - FAA runways and FAA CATS finances are marked "Use" but are not loaded.
> - Terminal pressure is not passengers per gate: it is planes on short daytime stops against gates,
>   measured for Boston and Providence only. Runway use and busiest hours are not calculated.

For each question the agent must answer: what we calculate, which fields we need, which source we rely on, and how sure we can be.
Checked on 2026-12-28 against each source's own documentation and sample data.

## Overview

| Question | We calculate | Rely on | Confidence |
|---|---|---|---|
| 1. New England terminal expansion | Growth, added passengers, % of seats filled, passengers per gate | T-100 by airport, TAF, OpenStreetMap gates | Medium |
| 2. LA vs Santa Ana congestion | Delays, taxi time, runway use | On-Time Performance, T-100 by airport, FAA runways | Medium to high |
| 3. Anchorage long haul | Long flights / all flights | T-100 by route | High |
| 4. SFO unmet demand | Passengers turned away from full flights | T-100 by route, TAF | Low to medium |

## Question 1: Which airports in New England are strong candidates for terminal expansion?

**What it really asks:** where will more passengers come, and is the airport already under pressure?

| We need to know | Calculation | Fields | Source |
|---|---|---|---|
| Which airports are in New England | State is CT, ME, MA, NH, RI or VT | origin state | T-100 by route |
| Will demand grow? | Yearly growth, 2025 to 2035 | five passenger columns, added together | TAF |
| How many more passengers? | 2035 passengers - 2025 passengers | same | TAF |
| Are flights already full? | Passengers / seats | `total_passengers`, `total_seats` | T-100 by airport |
| Is it growing now? | Last 12 months vs the 12 before | `total_passengers` | T-100 by airport |
| Can the runways take more flights? | Takeoffs and landings / long runways | `total_departures`; runway `LENGTH` | T-100 by airport, FAA runways |
| Is the terminal busy? | Boarding passengers / gates | `total_passengers`; `aeroway=gate`, `ref` | T-100 by airport, OpenStreetMap |
| Can the airport support a project? | Revenue compared with costs and debt | Form 127 | CATS |

**First gate counts:** Boston 110, Providence 24. Boston handles about 191,000 boarding passengers per gate a year; SFO, for comparison, about 243,000 with 109 gates.
**Limit:** volunteers map the gates, so check the counts for any airport we recommend. Passengers per gate shows pressure; it does not prove a terminal is full.

## Question 2: Compare LA and Santa Ana airport congestion levels

**What it really asks:** which airport is more strained, and is the cause the airport or something else?

| We need to know | Calculation | Fields | Source |
|---|---|---|---|
| Do planes queue to take off? | Average taxi-out minutes | `TaxiOut` | On-Time |
| Do flights leave late? | Flights 15+ min late / all flights | `DepDel15` | On-Time |
| Is the air traffic system the cause? | Air traffic delay minutes per arrival | `NASDelay`, kept apart from `CarrierDelay`, `WeatherDelay`, `LateAircraftDelay` | On-Time |
| How bad are the busiest hours? | Busiest-hour flights vs a normal hour | `DepTimeBlk`, `ArrTimeBlk` | On-Time |
| How hard do the runways work? | Takeoffs and landings / long runways | `total_departures`; runway `LENGTH` | T-100 by airport, FAA runways |

**Assumption:** "LA" means LAX. **Limit:** delays cover only the airlines that report them.

## Question 3: What is the percentage of long haul flights out of Anchorage airport?

**What it really asks:** a simple share, but the answer depends on whether cargo is included.

| We need to know | Calculation | Fields | Source |
|---|---|---|---|
| Which flights are long haul? | Distance of 3,000 miles or more | `DISTANCE` | T-100 by route |
| What share are they? | Long-haul flights / all flights | `DEPARTURES_PERFORMED` | T-100 by route |
| Passenger or cargo? | The same share for each | `AIRCRAFT_CONFIG` | T-100 by route |

**First result (Sep 2025 to Aug 2026):** 4.3% of passenger flights, 51.4% of cargo flights, 29.3% of all flights.
**Assumption:** 3,000 miles. There is no single definition, so the user can change it.

## Question 4: What is the unmet flight demand in SFO airport and why?

**What it really asks:** how many people wanted to fly but could not, and what stopped them. Nobody records this, so we estimate it.

| We need to know | Calculation | Fields | Source |
|---|---|---|---|
| How many are turned away now? | Estimate from how full each route is, by month | `PASSENGERS`, `SEATS` | T-100 by route |
| How many flights is that? | Turned-away passengers / passengers a typical flight carries | `SEATS`, `DEPARTURES_PERFORMED` | T-100 by route |
| Will the gap grow? | Seats needed in 2035 - seats today | five passenger columns; `total_seats` | TAF, T-100 by airport |
| Why: which routes? | Fullest routes first | `PASSENGERS`, `SEATS` | T-100 by route |
| Why: is the airport the limit? | The congestion measures from question 2 | see question 2 | On-Time, FAA runways |

**First result:** about 1.2 to 4.7 million passengers a year. This used yearly averages; monthly data should improve it.
**About TAF:** the FAA forecasts demand without asking whether the airport can handle it. At airports that have long been constrained, past limits may be built in, so TAF could understate SFO's unmet demand.
**Only clues, no direct answer:** people put off by price, or routes that do not exist. High fares on full routes would be a clue (BTS ticket survey, not used for now).

## So which sources do we need?

| Source | Q1 | Q2 | Q3 | Q4 | Role | Without it |
|---|:-:|:-:|:-:|:-:|---|---|
| T-100 by route | Yes | | Yes | Yes | **Required** | Questions 3 and 4 cannot be answered |
| On-Time Performance | | Yes | | Yes | **Required** | No way to measure congestion |
| TAF | Yes | | | Yes | **Required** | No view of future demand |
| T-100 by airport | Yes | Yes | | Yes | Improves | Use totals from the route file instead; no live traffic |
| FAA runways | Yes | Yes | | Yes | Improves | Cannot tell a terminal problem from a runway problem |
| OpenStreetMap gates | Yes | | | | Improves | No measure of terminal pressure |
| CATS finances | Yes | | | | Improves | Cannot tell whether an airport can support a project |

**Keeping dependence low:** three sources are enough to answer all four questions. Everything except T-100 by airport is saved in the project, so an outage at a source does not stop the app. T-100 by airport is called live and falls back to the saved route file. Every answer shows the dates of its data.

---

# Reference: the sources

## Decision

| Source | Decision | Rely on it for |
|---|---|---|
| 1. BTS T-100 by airport | **Use** | Current passengers, seats, flights and recent growth |
| 2. BTS T-100 by route | **Use** | Long-haul share, fullest routes, unmet demand estimate |
| 3. BTS On-Time Performance | **Use** | Delays, taxi time, busiest hours |
| 4. FAA Terminal Area Forecast (TAF) | **Use** | Future passengers and flights |
| 5. FAA airports and runways | **Use** | Runway count and length |
| 6. OpenStreetMap | **Use** | Gate counts |
| 7. FAA CATS | **Use** | Airport revenue, costs and debt |
| USAspending | Later, if needed | Federal grants already going to an airport |
| FAA NPIAS | Later, if needed | Estimated development cost per airport |
| FAA airport capacity profiles | Later, if needed | Hourly runway limits at larger airports |
| BTS ticket survey (DB1B, DB1C) | Later, if needed | Fares, as a clue to unmet demand |
| FAA NAS Status | Skip | Shows only today's delays |
| AviationWeather | Skip | Current weather adds little to an investment decision |
| OpenSky | Skip | Past flights were refused without an account |
| Census | Skip for now | Local population; needs a key |

## What each source provides

| Source | One row is | Main data | Period | Access |
|---|---|---|---|---|
| 1. T-100 by airport | Airport and month | Departures, passengers, seats, % of seats filled, freight, average distance; domestic and international | Jan 2014 to Aug 2026 | Live API, no key |
| 2. T-100 by route | Airline, route, aircraft type and month | Origin, destination, miles, flights, seats, passengers, freight, passenger or cargo aircraft | Monthly; 2025 and 2026 downloaded | Web form download |
| 3. On-Time Performance | One flight | Scheduled and actual times, taxi time, cancellations, delay minutes by cause | From 1987; latest month checked is Jul 2026 | Monthly file |
| 4. TAF | Airport and year | Boarding passengers, takeoffs and landings, by type | History, plus forecast to 2055 | Yearly file |
| 5. FAA airports and runways | Airport or runway | Name, location, status; runway length, width, surface | Current | Live API, no key |
| 6. OpenStreetMap | Map object | Gates with numbers; some terminal outlines | Current | Live API (Overpass), no key |
| 7. FAA CATS | Airport and financial year | Form 127: revenue, expenses, debt | Yearly, almost a year behind | CSV export, one region and year at a time |

## Side by side

| Data we need | 1. T-100 airport | 2. T-100 route | 3. On-Time | 4. TAF | 5. FAA runways | 6. OpenStreetMap | 7. CATS |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Passengers now | **Main** | Yes | | Yes | | | |
| Seats and % filled | **Main** | By route | | | | | |
| Flights now | **Main** | Yes | Partial | Yes | | | |
| Route distance | Average only | **Main** | Partial | | | | |
| Passenger vs cargo flights | | **Main** | | | | | |
| Delays and causes | | | **Main** | | | | |
| Taxi time and busiest hours | | | **Main** | | | | |
| Future demand | | | | **Main** | | | |
| Private and military flights | | | | **Main** | | | |
| Runways | | | | | **Main** | | |
| Gates | | | | | | **Main** | |
| Airport finances | | | | | | | **Main** |

"Main" is the source to rely on. "Partial" means it covers only the airlines that report on-time data.

## When sources overlap

| Overlap | Rely on | Why |
|---|---|---|
| Passengers: T-100 vs TAF | T-100 for today, TAF for the future | T-100 is monthly and newer. TAF uses T-100 as an input. |
| Passengers: T-100 airport vs route | Airport file for totals, route file for detail | They agree: both give SFO 26,498,215 for Sep 2025 to Aug 2026. |
| Flights: T-100 vs On-Time | T-100 | On-Time covers only reporting airlines and has no cargo-only flights. |
| Flights: T-100 vs TAF | T-100 for airline flights, TAF for all aircraft | TAF also counts private and military flights, and counts takeoffs *and* landings. |
| Delays: On-Time vs NAS Status | On-Time | It has history; NAS Status covers only the present. |

Do not add or divide figures from two sources without checking the period. TAF years run October to September; T-100 is by calendar month.

## Known problems

- **Airport codes differ.** Phoenix-Mesa is `AZA` in BTS and `IWA` in FAA data. Palm Beach is `DJT` in BTS and `PBI` in TAF. Use the DOT numeric airport ID as our key. FAA files do not include it, so they need a small code-mapping table.
- **Passengers are counted per nonstop flight.** Someone connecting at an airport is counted there too.
- **Some T-100 API column names are unclear.** `outbound_international_1` means outbound international passengers.
- **TAF passengers are split over five columns** that must be added together. Airport codes in the file have trailing spaces.
- **The FAA runway API has a rate limit.** We hit it once during testing.
- **OpenStreetMap gates are volunteer data.** Count distinct gate numbers, not map points: SFO has 121 points but 109 numbers. Terminal outlines are incomplete, so we do not use terminal size. The app must credit OpenStreetMap.
- **CATS marks missing values with a hyphen.** `$0` means the airport reported zero, so the two must not be mixed up. The FAA also says the reports may not cover every airport required to file.

## What we can and cannot know

| Topic | Can we know it? | How |
|---|---|---|
| Airport revenue, costs, debt | Yes | CATS |
| Gate counts | Mostly | OpenStreetMap, with checks |
| Terminal size | Partly | OpenStreetMap outlines are incomplete |
| Construction cost | Partly | NPIAS has an estimate per airport, not per project |
| Runway limits | Larger airports only | Capacity profiles: SFO and Boston 2019, LAX 2014; none found for Santa Ana |
| People who could not fly | Estimate only | Modeled from how full flights are |
| Exact profit of a project | No | Needs project plans and private financial data |

So the tool can say where demand and pressure are high, and whether an airport looks able to support a project. It cannot predict a project's profit.

## Still to check

| Item | Status |
|---|---|
| CATS export | Described in the FAA's public guide; not tried yet |
| OpenStreetMap gates | Tested for SFO, Boston and Providence only |
| NPIAS, capacity profiles, ticket survey | Known from search results only; files not opened |

## Links

1. T-100 by airport: https://data.bts.gov/resource/r495-tyji.json
2. T-100 by route: https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45
3. On-Time Performance, monthly files: `https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_YYYY_M.zip`
4. TAF: https://taf.faa.gov/
5. FAA runways: https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/Runways/FeatureServer/0 and airports: https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/US_Airport/FeatureServer/0
6. OpenStreetMap: https://overpass-api.de/api/interpreter
7. CATS: https://cats.airports.faa.gov/ and its guide: https://cats.airports.faa.gov/PublicUserGuide.pdf

TAF method: https://taf.faa.gov/Downloads/FinalForecastProcessfor2024TAF.pdf

Later, if needed:
- USAspending: https://api.usaspending.gov/docs/endpoints
- NPIAS: https://www.faa.gov/airports/planning_capacity/npias/current
- Capacity profiles: https://www.faa.gov/airports/planning_capacity/profiles
- BTS ticket survey: https://www.bts.gov/topics/airlines-and-airports/origin-and-destination-survey-data
