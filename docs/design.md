# Design

Airport Investment Intelligence Agent: a chat that helps a firm investing in US airport
modernization find where added flight and passenger capacity is most likely to pay off.

The main rule: **code produces every figure, score and verdict. AI chooses the calculation and
explains the result.** The same question on the same data gives the same figures.

It is a first screening of US airports: it does not predict project cost or profit, or know whether
a terminal is full.

## 1. Scoring

Traffic figures cover the latest 12 months loaded. **Our choice** marks a number with no industry
standard behind it.

### Expansion candidates

| Check | Passes when | State today |
|---|---|---|
| Demand | Forecast growth **and** share of seats filled are both above the median of US airports of similar size | Works |
| Gates | Planes on short daytime stops fill at least 70% of gates | Measured for Boston and Providence only |
| Finances | Revenue covers costs and debt | Data not loaded |

**Strong** passes all three. **Possible** passes demand, but another check fails or has no data.
**Weak** does not pass demand. So **no airport can be rated Strong today**.

| Cutoff | Reason | Whose |
|---|---|---|
| At least 250,000 boarding passengers a year (the user can raise it) | Very small airports swing widely and are unlikely targets | Our choice |
| Size groups by share of US passengers: large 1% or more, medium 0.25%, small 0.05%, else non-hub | Compare like with like | FAA hub shares, on our traffic figures |
| Above the median on both | Growth alone can come from a small base; full planes alone need not last | Our choice |
| Yearly growth of the FAA forecast, 2025 to 2035 | A terminal is a long-term project | Our choice of period |
| Gates heavily used from 70% | Gates cannot all be busy all day, so pressure starts well below 100% | Our choice |
| "Close" when the weaker demand measure is within 0.1 points of the median | A small data update could flip it | Our choice |

Airports with one verdict are ordered by forecast added passengers, or by growth on request.
Airports without the figures for the demand check cannot be judged.

### Congestion

The score averages an airport's place (0 to 100) among US airports in three measures: extra
taxi-out time over the quickest 10% at the same airport, so a large airfield is not counted as a
queue; the share of departures 15 minutes or more late, which passengers feel; and air traffic
control delay per arrival, which points at the airport and airspace rather than one airline.

Our choices: compare only airports with 250,000+ passengers and 1,000+ reported departures; weigh
the measures equally, having no basis to prefer one; call 75 and up High and below 25 Low; call
scores less than 10 apart about equal.

### Long haul

Departures of **3,000 miles or more** divided by all departures, shown for passenger, cargo and all
flights. There is no single definition, so 3,000 is our choice; the user can set 1,000 to 9,000,
and the result also shows the share 500 miles either side. Anchorage, data to August 2026: 4.3% of
passenger flights and 51.2% of cargo flights.

### Unmet demand

Nobody records who wanted to fly and could not, so we model it from how full each passenger route
is. Demand varies from flight to flight, so a route 85% full on average still turns people away on
busy days. For each route and month we find the average demand that would produce the observed
fill; demand above the seats flown is "turned away". We do this with a typical swing of 20% and of
35% and report both ends.

Our choices: the two swings, which change the result most because the real variation is not public;
working month by month, so full summer months are not hidden by a yearly average; skipping a
route-month with fewer than 20 flights; and limiting how high modelled demand can go, so a nearly
full route does not give extreme numbers.

The "why" comes from fixed rules on the tightest routes, the congestion score, nearby airports and
the seats the 2035 forecast would need. These are clues, not proof. When the data cannot support an
estimate, the answer should say so instead of showing a number.

SFO, data to August 2026: about 840,000 to 3,900,000 passengers a year turned away, or 3.2% to 15.1% of the passengers who fly today.

## 2. Where and how AI is used

```mermaid
flowchart LR
  U[Question] --> M[AI model]
  M -->|tool and inputs| T[Fixed calculation]
  D[(Public data, loaded ahead)] --> T
  T -->|table, reasons, sources| P[Page]
  T -->|short version| M
  M -->|2 to 4 sentences| P
```

The model reads the question and picks one of five tools (four calculations and an airport lookup),
and its inputs are checked against a fixed schema, so it cannot set a cutoff or supply data. The
page draws the table straight from the tool's result, with its missing data, assumptions and data
month; the model gets a short version and adds the conclusion, the main reason and the biggest gap.
A follow-up is answered from the earlier result or by running the tool again.

The instructions tell the model to use only figures a tool returned, keep estimates as ranges, keep
missing data apart from good or bad, and decline topics outside US airports. These are
instructions, not guarantees: nothing in code checks the model's sentences, and no test measures
how well a real model follows them.

## 3. Key tradeoffs

| We chose | Instead of | Why, and what it costs |
|---|---|---|
| A fixed calculation per question type | The model writing queries or scores | Repeatable and testable. A new kind of question needs new code |
| Three checks and a verdict | One weighted score | Missing data stays visible and no weights need defending. Ranking within a verdict is crude |
| Comparing with similar airports | Fixed targets | There are no standard targets. "Above the median" is relative, not proof of a shortage |
| Loading data ahead | Calling sources during the chat | Fast, and a source outage does not matter. Data is only as fresh as the last load |
| A database with a one-day cache | Data files in the code, or saved answers | SQL joins and updates without a deploy. Repeated reads take milliseconds instead of about two seconds, and users can still change assumptions. A corrected number can take a day to show |
| A modelled range | One number, or no answer | Shows the uncertainty. The range can be wide |

## 4. Assumptions, uncertainty and gaps

- A terminal expansion means the passenger building and gates. Runways are not checked. "LA" means
  Los Angeles (LAX).
- Gate use comes from one month (July 2026), from volunteer-mapped gates and incomplete airline
  records. Long stops are skipped, so overnight parking does not look like a busy terminal.
- Delays cover only the airlines that must report them, not foreign or cargo airlines.
- Unmet demand cannot be checked directly. It leaves out price, missing routes and airline limits
  such as crew.
- We do not check the FAA forecast. Connecting passengers are counted. Voice is not built.

## 5. What next

1. Load airport finances, so Strong becomes possible.
2. Measure gates at more airports over several months, and add the runway check.
3. Test the unmet demand model against a second method based on the forecast.
4. Check the model's answers automatically.
