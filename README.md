# Airport Investment Intelligence Agent

A chat that helps analysts find US airports where modernization is most likely to pay off through
added flight and passenger capacity. In the app it is called Airport Advisor.

It answers four kinds of question, each with a fixed calculation in code on public data:

- Which airports in a region are candidates for terminal expansion?
- How congested is an airport, compared with another?
- What share of an airport's flights are long haul?
- How much unmet demand does an airport have, and why?

It also looks up passengers, seats and flights by year, with the newest months read from the public API.

AI chooses the calculation and explains the result. It does not produce the figures. See
[docs/design.md](docs/design.md) for the scoring, tradeoffs and use of AI.

**Current limits:** this is a first screening, so it does not predict project cost or profit, or
show how full a terminal is. Unmet demand is a modelled range. Voice is not built.

Built with Next.js, TypeScript, the Vercel AI SDK, Postgres and Drizzle.

## Run it

You need Node 22.13 or newer and a Postgres database (we use Supabase).

### 1. Install and configure

```bash
npm ci
cp .env.example .env.local
```

| Variable | Needed | Used for |
|---|---|---|
| `DATABASE_URL` | Yes | The app: airport data and saved conversations, as the `airport_app` user |
| `DATABASE_LOADER_URL` | To load data | The loader scripts, as the `airport_loader` user |
| `APP_URL`, `DATA_REFRESH_SECRET` | No | After loading, the scripts tell this app to drop its saved results. The app and the scripts need the same long random secret. Without them, old data can show for up to a day |
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | A Gemini key for people who do not add their own |

Without a site key, the chat asks each person for a Gemini, OpenAI or Anthropic key.

### 2. Create the tables

With a database admin user, run the files in `src/server/db/migrations` in number order, once
each, on a database that does not have these tables yet. Running a file again fails. For example,
with `psql` in a bash shell:

```bash
for file in src/server/db/migrations/*.sql; do psql "<admin connection address>" -v ON_ERROR_STOP=1 -f "$file" || break; done
```

The files create the `airport_app` and `airport_loader` roles without a login. Give each one a
login and a password, then put their addresses in `.env.local`:

```sql
alter role airport_app login password '<password>';
alter role airport_loader login password '<password>';
```

### 3. Load the data

Run in this order. The scripts read `.env.local` and download from the public sources, so they
take a while.

```bash
npm run db:seed         # regions and their states
npm run load:airports   # airports
npm run load:traffic    # traffic by airport, traffic by route, passenger forecast
npm run load:gates      # gates at each airport, from OpenStreetMap
npm run load:delays     # 12 months of delays and taxi times
```

`load:traffic` can load one part: `npm run load:traffic -- traffic`, `routes` or `forecasts`.
`load:gates` and `load:delays` need the airport traffic first. `load:delays` skips months already loaded.

### 4. Start

```bash
npm run dev     # development, http://localhost:3000
npm run build   # production build
npm start       # run the production build
```

The pages are the home page, `/chat` and `/how-it-works`.

## Checks

```bash
npm run check   # types, unused code, module boundaries
npm test        # tests, with an in-memory database
```

GitHub Actions runs both, plus `npm run build`, on every pull request and on pushes to `main`.

## Folders

| Folder | Contents |
|---|---|
| `src/app` | Pages and API routes |
| `src/front` | Components and features of the pages |
| `src/server/agent` | The agent, its instructions and tools |
| `src/server/modules/airports` | The calculations: scoring, congestion, unmet demand |
| `src/server/modules/conversations` | Saved conversations |
| `src/server/db` | Connection, cache, seed and migrations. Each module defines its tables in its `tables.ts` |
| `src/server/infra` | AI providers, API keys, cookies |
| `src/common` | Shared types, data and all screen texts (`messages/en.json`) |
| `scripts` | Data loaders and the boundary check |
| `test` | All tests, in the same folders as the code they test, and their helpers |
| `docs` | Design and research notes |

`npm run check:boundaries` enforces which folder may import which, and that a module holds only the fixed files
(`action`, `service`, `repository`, `schemas`, `types`, `tables`, `utils`, `constants`, `config`, `public`).

## Documents

- [Design](docs/design.md): the current design.

Research notes written before the build. Where they differ from the design or the code, the code
is right.

- [From question to data](docs/data-sources.md)
- [Data gaps](docs/gap-analysis.md)
- [Question 1 research](docs/question-1.md)
- [Question 1 tool parameters](docs/question-1-parameters.md)
- [Vercel AI SDK brief](docs/vercel-ai-sdk-brief.md)

Photo credits: [src/front/photos/CREDITS.md](src/front/photos/CREDITS.md).
