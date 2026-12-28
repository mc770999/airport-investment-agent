# Design

Airport Investment Intelligence Agent: a chat that helps a firm investing in US airport
modernization find where added flight and passenger capacity is most likely to pay off.

The main rule: **code produces every figure and score. AI chooses the calculation and
explains the result.** The same question on the same data gives the same figures.

It is a first screening of US airports: it does not predict project cost or profit, or know whether
a terminal is full.

## 1. Scoring

Traffic figures cover the latest 12 months loaded. **Our choice** marks a number with no industry
standard behind it.

### Expansion candidates

The question is about one region, so an airport is compared only with the others in its region.
Three measured facts:

| Fact | Measured as | Why |
|---|---|---|
| Growth | Average yearly change in boarding passengers | More people are coming |
| Full planes | Share of seats filled, last 12 months | Demand already uses the seats flown |
| Busy gates | Boarding passengers per gate, last 12 months | The gates we have work hard |

Each fact becomes a **place from 0 to 100**: the share of the region's other scored airports that are
lower. The score is the plain average of the three places. This puts percentages and passenger
counts on one scale without inventing cutoffs. Scores less than 10 apart are called about equal.

| Choice | Reason | Whose |
|---|---|---|
| Growth uses at most the last five years, without COVID | Traffic in the year to August 2023 was back at about 99% of the year to August 2019, so that is the first normal year. Older years say little about today | Our choice |
| Recent years count more: with three yearly changes the weights are 1, 2, 3 | A rise last year matters more than one three years ago. Weights of 1, 2, 4 give the same top four in New England | Our choice |
| Only airports with gate data are scored | Without it we would have to guess. Others are named as "no gate data", never "no gates" | Our choice |
| Equal weights for the three facts | We have no basis to prefer one | Our choice |

Gate counts come from OpenStreetMap, because we found no free official list. It covers 98% of airports
above 1 million boarding passengers and 89% of those from 250,000 to 1 million, but few small ones.
Only gates with a number count. A better published source can replace a count, and each count is
stored with its source. The result also says which airports would lead without the gate counts, and warns when an
airport has five gates or fewer.

New England, data to August 2026: Portland 80 and New Haven 77 are about equal at the top, followed by
Boston and Bangor with 67. New Haven rests on 3 gates.

The FAA forecast is not in this score. It is itself an estimate, and we score only what was measured.

### Congestion

The score averages an airport's place (0 to 100) among US airports in three measures: extra
taxi-out time over the quickest 10% at the same airport, so a large airfield is not counted as a
queue; the share of departures 15 minutes or more late, which passengers feel; and system
delay per arrival (ordinary bad weather, airport operations, heavy traffic and air traffic control),
which points at the airport and airspace rather than one airline.

Our choices: compare only airports with 250,000+ passengers and 1,000+ reported departures; weigh
the measures equally, having no basis to prefer one; call 75 and up High and below 25 Low; call
scores less than 10 apart about equal.

A runway at SFO was closed from March 30 to September 29, 2026, and the FAA limited arrivals. The
score is not corrected for it, but every SFO result says so while those months are in the data. Such
events are entered by hand, so others can be missing.

### Long haul

Departures of **3,000 miles or more** divided by all departures, shown for passenger, cargo and all
flights. There is no single definition, so 3,000 is our choice; the user can set 1,000 to 9,000,
and the result also shows the share 500 miles either side. Anchorage, data to August 2026: 4.3% of
passenger flights and 51.2% of cargo flights.

### Unmet demand

Nobody records who wanted to fly and could not, so we model it from how full each passenger route
is. Demand varies from flight to flight, so a route 85% full on average still turns people away on
busy days. For each route and month we find the average demand that would produce the observed
fill; demand above the seats flown is
passengers who did not get a seat on their first-choice flight. We do this with a typical swing of 20% and of
35% and report both ends.

This is an **upper limit** for unmet demand: most of these people take another flight and are already
counted as passengers. The same method gives nearby airports a number too, shown for comparison.

Our choices: the two swings, which change the result most because the real variation is not public;
working month by month, so full summer months are not hidden by a yearly average; skipping a
route-month with fewer than 20 flights; and limiting how high modelled demand can go, so a nearly
full route does not give extreme numbers.

The "why" comes from fixed rules on the routes with the largest estimates, the congestion score, nearby airports and
the seats the 2035 forecast would need. These are clues, not proof. When the data cannot support an
estimate, the answer should say so instead of showing a number.

SFO, data to August 2026: about 840,000 to 3,900,000 passengers a year without a
first-choice seat, or 3.2% to 15.1% of the passengers who fly today. San Jose has 1.5% to 8.0% and
Oakland 1.6% to 8.6%.

## 2. Where and how AI is used

```mermaid
flowchart LR
  U[Question] --> M[AI model]
  M -->|tool and inputs| T[Fixed calculation]
  D[(Public data, loaded ahead)] --> T
  A[Public API, newest months] --> T
  T -->|table, reasons, sources| P[Page]
  T -->|short version| M
  M -->|2 to 4 sentences| P
```

The model reads the question and picks one of six tools (four calculations, a traffic lookup and an airport lookup),
and its inputs are checked against a fixed schema, so it cannot supply data or change a formula. It can set only the smallest airport size, the order of the list, the years to look up and the
long haul distance, within limits. The
page draws the table straight from the tool's result, with its missing data, assumptions and data
month; the model gets a short version and adds the conclusion, the main reason and the biggest gap.
A follow-up is answered from the earlier result or by running the tool again.

The traffic lookup answers plain questions such as "how many passengers did Boston have in 2024?". It
reads our saved data and asks the Department of Transportation's API for months we have not loaded
yet. If the API does not answer, the result says so and shows the saved data. Live figures never
change a score.

The instructions tell the model to use only figures a tool returned, keep estimates as ranges, keep
missing data apart from good or bad, and decline topics outside US airports. These are
instructions, not guarantees: nothing in code checks the model's sentences, and no test measures
how well a real model follows them.

## 3. Key tradeoffs

| We chose | Instead of | Why, and what it costs |
|---|---|---|
| A fixed calculation per question type | The model writing queries or scores | Repeatable and testable. A new kind of question needs new code |
| One score from three places in the region | Pass or fail checks with cutoffs | One number to rank by, and the three facts stay visible. A place shows order, not distance, and it is relative: it does not prove a shortage |
| Loading data ahead for scores, a live call for newer facts | Calling sources for everything | A ranking needs thousands of rows, and the API takes 5 to 8 seconds and is sometimes busy. Scores are only as fresh as the last load |
| A database with a one-day cache | Data files in the code, or saved answers | SQL joins and updates without a deploy. Repeated reads take milliseconds instead of about two seconds, and users can still change assumptions. Each cached read is tagged with its tables, and the loaders tell the app which tables changed. If that call fails, old numbers can stay for up to about a day |
| A modelled range | One number, or no answer | Shows the uncertainty. The range can be wide |

## 4. Assumptions, uncertainty and gaps

- A terminal expansion means the passenger building and gates. Runways are not checked. "LA" means
  Los Angeles (LAX).
- We do not know how full a terminal building is.
- Delays cover only the airlines that must report them, not foreign or cargo airlines.
- Unmet demand cannot be checked directly. It leaves out price, missing routes and airline limits
  such as crew.
- Gate counts can be incomplete, and a gate is not a measure of building size.
- We do not check the FAA forecast, which is used only in the unmet demand reasons. Connecting passengers are counted. Voice is not built.

## 5. What next

1. Add the runway check, to see whether more gates could bring more flights.
2. Test the unmet demand model against a second method based on the forecast.
3. Check the model's answers automatically.
