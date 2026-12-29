# Architecture and design

This document explains how the app works, how it scores airports, where AI is used, and what we traded away.
Details for each question are in [question 1](question-1.md), [question 2](question-2.md),
[question 3](question-3.md) and [question 4](question-4.md).

## 1. What it does

It is a chat for analysts who look for US airports where more flight and passenger capacity could pay off.
It answers four kinds of question:

| # | Example question | Answer | Works for |
|---|---|---|---|
| 1 | Which airports in New England are strong candidates for terminal expansion? | Ranked table with a score from 0 to 100 | Any of the 9 US Census divisions |
| 2 | Compare LA and Santa Ana airport congestion levels | Four measures side by side, then an estimated score | Any two covered airports |
| 3 | What is the percentage of long haul flights out of Anchorage airport? | A share of flights, with the distance used | Any covered airport |
| 4 | What is the unmet flight demand in SFO airport and why? | An estimated range, then clues why | Covered airports with enough flights |

A covered airport is an open US airport, in one of the 9 divisions, with a known gate count.

Users can ask follow-ups such as "why?", change some assumptions, ask for an Excel, CSV, PDF or Markdown file,
and speak a question.

**What it does not do**

- It does not calculate project cost, return or profit. It is a first screening, not investment advice.
- It does not forecast future traffic.
- It cannot see crowding inside a terminal, or at security, check-in or baggage.
- It covers the US only.

## 2. The parts and how a question flows

The app is one Next.js project. It has pages, API routes and server code. Data is in Postgres (we use Supabase),
read through Drizzle. The agent is built with the Vercel AI SDK.

```mermaid
flowchart TD
  Q["Question in the chat page"] --> R["API route: /api/chat"]
  R --> M["Agent: AI model in a loop"]
  M -->|"picks a tool and its inputs"| T["Tool"]
  T --> A["Action: checks input and output"]
  A --> S["Service: the calculation"]
  S --> P["Repository: database queries"]
  P --> D[("Postgres")]
  T -->|"table ready to show"| V["Result table on the page"]
  T -->|"same table"| M
  M -->|"short explanation"| X["Text on the page"]
```

The data gets into the database separately, not while a question is answered.

```mermaid
flowchart LR
  API["DOT traffic API"] --> CRON["Weekly Vercel job"]
  API --> LOAD["Load scripts, run by hand"]
  FILES["DOT file downloads"] --> LOAD
  FAA["FAA runway service"] --> LOAD
  MAP["OpenStreetMap"] --> LOAD
  CRON --> DB[("Postgres")]
  LOAD --> DB
```

**Layers, each with one rule**

| Layer | Folder | Rule |
|---|---|---|
| Pages and API routes | `src/app`, `src/front` | Show what the server sends |
| Agent and tools | `src/server/agent` | A tool reaches data only through an action. It holds wording, not formulas |
| Action | `action.ts` in each module | Validates what goes in and what comes out |
| Service | `service.ts`, `utils.ts` | All calculations |
| Repository | `repository.ts` | The only module file that talks to the database |
| Infra | `src/server/infra` | Outside services: AI providers, traffic API, file storage, documents |

`npm run check` enforces the import rules between layers. It runs on every pull request.

**Follow-ups.** The model gets the conversation, so "and Boston?" makes sense. Settings the user changed (weights,
long flight rules, the "very full" limit) are remembered by code, not by the model. Code reads them from the saved
conversation and hands them to the tools.

## 3. Scoring methodology

All formulas, weights and limits are in
[`config.ts`](../src/server/modules/airports/config.ts) and
[`utils.ts`](../src/server/modules/airports/utils.ts). The same input gives the same numbers every time.

**Weights, scales and limits are our own judgement.** No public source or industry standard sets them. Results
say so.

**Fixed scales.** A measure gets no points at the bottom of its scale, all points at the top, and points in
proportion between. Scores do not depend on which other airports are in the list.

### Question 1: terminal expansion candidates ([details](question-1.md))

| Measure | Weight | No points at | All points from | Why it counts | Kind |
|---|---|---|---|---|---|
| Passengers per gate, last 12 months | 40 | 0 | 200,000 | Busy gates are the most direct public sign that a terminal needs room | Estimate |
| Passenger growth a year, over 4 years of 12 months | 25 | 0% | 10% | Expansion takes years, so steady growth matters | Measured |
| Seats filled | 20 | 60% | 85% | Full planes mean more flights are needed, and flights need gates | Measured |
| Change in the last 12 months | 15 | -5% | +10% | Shows if growth continues. One year can be unusual | Measured |

- The score is **an estimate**. It depends on our weights and on gate counts, which mostly come from volunteers.
- Scores less than 5 points apart count as about equal.
- An airport with 5 gates or fewer also shows its score with 2 more gates.
- An airport with missing months gets no score.
- Users can change the weights. Weights they do not name keep our proportions. The total must be 100.
  Passengers per gate at 0% gives a ranking from measured figures only.

### Question 2: congestion ([details](question-2.md))

The real numbers come first, then a score. The four measures have different units, so any total depends on
choices we had to make.

| Measure (over 12 months) | Weight | No points at | All points from | Kind |
|---|---|---|---|---|
| Share of departures 15 minutes late or more | 25 | 15% | 30% | Measured |
| Waiting for takeoff, minutes a flight | 25 | 4 | 14 | Calculated from measured times |
| Air traffic delay, minutes an arriving flight | 25 | 0 | 8 | Measured |
| Airline takeoffs per runway of 5,000 feet or more | 25 | 0 | 100,000 | Estimate |

- "Waiting" is the time from gate to takeoff beyond a quiet time at the same airport. Quiet means what the
  fastest 10% of departures needed in that month.
- A difference below 10% in one measure is "about the same". Total scores less than 5 points apart are "about
  equal".
- Delay data covers only flights inside the US by the reporting airlines, the larger ones. Cancelled flights are
  not counted in the delay measures. Below 50% coverage the result warns.
- Takeoffs are airline takeoffs, cargo included. Private and military flights are not counted.
- A missing number is shown as missing, never as zero. An airport with a missing measure gets no score.
- Users can change the weights and can compare only some measures. They cannot change formulas or scales.

### Question 3: long flights ([details](question-3.md))

Long flights divided by all flights from the airport, over 12 months. No score.

- Long means **3,000 miles or more**. There is no official distance. This is our choice, and it changes the
  answer a lot, so results also show the share at 2,500 miles.
- **Passenger flights** by default, because they use the passenger terminal. Cargo and all flights are shown too.
- Users can set 500 to 9,000 miles, or hours (at 500 miles an hour), and choose which flights to count.
- A flight with no distance in the data stays in the total and is never counted as long.

### Question 4: unmet demand ([details](question-4.md))

Nobody records who wanted to fly and could not. So the answer has three parts:

1. **Measured:** seats filled, and the share of passengers on routes in very full months (85% or more).
2. **Estimate:** passengers a year who did not get a seat on their first-choice flight, as a range.
3. **Clues why:** the routes with the largest estimates, delays, a known runway closure (SFO only) and nearby
   airports. Clues are not proof.

The estimate assumes that demand for a flight varies around its average, in a normal distribution. For each route
and month it finds the average demand that would fill planes as much as was measured. The spread is not public,
so we use 20% of the average for the low end and 35% for the high end. A fill above 95% counts as 95%. Route
months with fewer than 20 flights are left out.

**This is a rough estimate. The true number can be lower or higher.** It does not count lost passengers: many of
these people probably took another flight. It is compared with the median of other airports with 10 million
passengers a year or more.

Users can change the "very full" limit (70% to 95%). It does not change the estimate.

## 4. Where and how AI is used

**The model does four things:** it reads the question, picks a tool and fills in its inputs, explains the result,
and offers choices as buttons when it needs a decision. For files that are not airport results, such as a blank
template, it also writes the content.

**It does not calculate figures or scores.** The page shows the result table that code built.

| Rule | How it holds |
|---|---|
| Figures and scores in result tables come from fixed calculations | **Code.** Tools build the table. The model has no input that sets a figure |
| The model cannot query the database | **Code.** Tools call actions only. Import rules are checked |
| Inputs stay in range (weight totals, distance, "very full" limit, airport code format) | **Code** |
| The score of question 1 uses the remembered weights | **Code.** The ranking tool takes only a region |
| Files of airport results contain the app's figures | **Code.** The model only says which result to export |
| Files written by the model are labelled as written by AI | **Code** |
| At most 7 model steps for one answer, the last without tools | **Code** |
| Do not choose a weight, distance or limit the user did not give | **Instruction only.** The one exception: the user may ask the model to choose congestion weights |
| Use only figures that a tool returned in the written answer | **Instruction only.** No code checks the text |
| Answer only about US airports and airport investment | **Instruction only** |
| Do not say a terminal is full or a project will be profitable | **Instruction only** |

So the tables can be relied on as the app's calculation. The text beside them is written by a model and should be
checked against the table.

The instructions are in [`instructions.ts`](../src/server/agent/instructions.ts).

**Providers and keys**

- The chat works with Gemini, OpenAI, Anthropic or OpenRouter. Each person brings their own key. The site has no
  key for answers.
- The OpenRouter models are free open models with daily limits. The companies that run them may keep or train on
  questions.
- When the chosen OpenRouter model is busy or down, OpenRouter may answer with another of our free models.
- A key is saved in an `httpOnly` cookie for 30 days, not in the database. It is not sent to the model as text, and
  API keys typed into a question are hidden.

**Voice.** A recording (up to 60 seconds) becomes text in the question box, to check before sending. It uses the
person's Gemini or OpenAI key, or else the optional site key. The site key allows 20 uses a day from one network
address. Uses are counted for each user, without saving the address. Recordings are not saved.

**Files.** Excel, CSV, PDF and Markdown, up to 5 in one answer, kept in a private Supabase Storage bucket.

**Conversations** are saved in Postgres. There is no login: a cookie identifies the browser. The owner can share a
conversation. The tables are shown in [database diagrams](database.md).

## 5. Data sources

| Source | What it gives | How it is fetched | How often |
|---|---|---|---|
| US DOT [T-100 by airport](https://data.bts.gov/d/r495-tyji) | Passengers and seats by airport and month | **API** | By hand: `load:routes` checks the route file against it, and `load:gates` uses it to choose airports. Also weekly on Vercel or `load:traffic`, into a table no answer reads |
| US DOT Master Coordinate table (TranStats) | Airports, cities, states, locations | **File download**, through the TranStats web form | By hand: `load:airports` |
| US DOT T-100 Segment (TranStats) | Flights, passengers, seats and distance by route | **File download**, through the TranStats web form | By hand: `load:routes` |
| US DOT On-Time Performance (TranStats) | Late departures, taxi-out times, air traffic delay | **File download**, one zip a month | By hand: `load:delays` |
| FAA `US_Airport` and `Runways` layers | Runway lengths | **API** | By hand: `load:runways` |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) (Overpass) | Gates | **API** | By hand: `load:gates` |
| Wikipedia | Gate count of one airport (Worcester) | Typed into the code | Not updated |
| News reports ([links](question-4.md#sources)) | SFO runway closure dates | Typed into the code | Not updated |

All data that the answers use is loaded by hand, so it is as old as the last load. Question 1 reads the view
`airport_annual_traffic`, which `load:routes` refreshes from the route file. The weekly job (Mondays 06:00 UTC) still
fills `airport_traffic`, but no answer reads it. Each result shows its months.

## 6. Key tradeoffs

| We chose | Instead of | Why, and what it costs |
|---|---|---|
| Fixed calculations in code | Letting the model work from raw data | Repeatable and testable. Cost: only the questions we built can be answered |
| Saving data in Postgres | Calling sources for each question | The traffic API is not always available, most data comes as files, and it changes monthly. Cost: data is as old as the last load |
| Fixed scales | Ranking airports against each other | Scores compare across regions and keep the size of a gap. Cost: the scales are our judgement |
| Passengers per gate as the main measure | No measure of terminal pressure | The most direct public sign. Cost: gate counts are volunteer data, and small airports are sensitive to them |
| Real numbers before the congestion score | One score only | The reader can judge without our weights. Cost: a longer answer |
| A model-based range for unmet demand | No answer, or one number | Shows that it is uncertain. Cost: rests on an assumed spread |
| The route files for question 1 too, checked against the API | Keeping question 1 on the API table, updated weekly | One source of traffic for all answers. A load saves nothing if older months differ at all, or the newest by more than 1%. Cost: question 1 updates only by hand |
| Each user's own AI key | A site key for answers | No AI bill or abuse for the site. Cost: you need a key to try it |
| The server sends display-ready tables | The page working out figures | One place decides what is true. Cost: less flexible screens |

## 7. Assumptions, uncertainty and known gaps

**Assumptions**

- The weights, scales and limits in section 3 are ours.
- Growth compares 12-month years. Earlier years are left out because of COVID.
- In a congestion question, "LA" means LAX and "Santa Ana" means SNA.

**Uncertainty**

- Gate counts come mostly from volunteers. One gate can change a small airport's score a lot.
- The unmet demand estimate cannot be checked against any real record.
- Airlines report late, so the newest months can change.
- Runways that cross cannot all be used at once, so some airports look less busy than they are.

**Known gaps**

- **Honolulu (HNL)** has no gate count or route data. Its gates were attached to another code (HIK) at the same
  place, so HNL is not covered.
- Some other airports have no gate count, so they are not covered either.
- Runways do not count in the question 1 score.
- Nothing checks the model's written text against the figures.

## 8. What we would do next

1. Check the figures in the model's text against the tool results.
2. Test the agent with real models on a fixed set of questions, to measure tool choice and accuracy.
3. Fix HNL, and check the gate counts of the airports near the top of each region.
4. Schedule the loads that the answers use, and remove the weekly job that fills the unread table.
5. Cache data that changes only when a load runs.
6. Add evidence for a real investment view: FAA forecasts, airport finances, terminal capacity and project cost.
