# Airport Investment Intelligence Agent

A chat that helps analysts find US airports where modernization is most likely to pay off through
added flight and passenger capacity. In the app it is called Airport Advisor.

Code calculates every figure and score from public data. The AI chooses the calculation and explains the result.

**Live app:** [wonderful.menachemcohen.com](https://wonderful.menachemcohen.com). It is already deployed on Vercel,
so you can use it without installing anything. To get answers, add your own AI key in the chat.

**Start here:** [Architecture and design](docs/architecture.md): scoring method, tradeoffs, and how AI is used.

## Questions it answers

| Example question | The answer | Details |
|---|---|---|
| Which airports in New England are strong candidates for terminal expansion? | A ranking with a score. Works for any US region | [Question 1](docs/question-1.md) |
| Compare LA and Santa Ana airport congestion levels | Real numbers, then an estimated score | [Question 2](docs/question-2.md) |
| What is the percentage of long haul flights out of Anchorage airport? | A share of flights, with the distance used | [Question 3](docs/question-3.md) |
| What is the unmet flight demand in SFO airport and why? | An estimated range, with clues why | [Question 4](docs/question-4.md) |

Users can ask follow-ups, change weights and limits, ask for files, and speak a question.

Built with Next.js, TypeScript, the Vercel AI SDK, Postgres (Supabase) and Drizzle.

## Run it

These steps are only needed to run the app on your own computer.

You need Node 22.13 or newer and Postgres 17 or newer (we use Supabase).

### 1. Install and set the variables

```bash
npm ci
cp .env.example .env.local
```

| Variable | Needed | Used for |
|---|---|---|
| `DATABASE_URL` | Yes | Saved conversations and reading the airport data, as the `airport_app` user. With Supabase, use the transaction pooler address |
| `VOICE_GEMINI_API_KEY` | No | A Gemini key only for speech, so that everyone can speak a question |
| `DATABASE_LOADER_URL` | To load data | Writing the airport data, as the `airport_loader` user |
| `CRON_SECRET` | Only on Vercel | At least 16 random characters, so only Vercel can start the weekly load |
| `SUPABASE_URL` | For files | Address of the Supabase project, `https://<project>.supabase.co` |
| `SUPABASE_SECRET_KEY` | For files | A secret key (`sb_secret_...`) of that project. Only the server uses it |

The site has no AI key of its own for answers. The chat asks each person for a Gemini, OpenAI, Anthropic or OpenRouter key.
The OpenRouter models are free open models with daily limits, and their providers may keep or train on questions.

A question can also be spoken: the recording becomes text in the question box, to check before sending.
It uses the person's own Gemini or OpenAI key, or `VOICE_GEMINI_API_KEY` when they have neither. Recordings are not saved.
The site's key can be used 20 times a day from one network address. The table `voice_uses` counts this for each user, without saving the address.

The agent can create Excel, CSV, PDF and Markdown files. For this, create a **private** bucket named
`agent-files` in Supabase Storage. Files are saved as `<conversation id>/<message id>/<file id>_<name>` and
are deleted with their answer or conversation. Without the two `SUPABASE_` variables the agent says it cannot save files.
For airport figures the agent only chooses a result, and the server fills in the file. Files that the AI writes itself are marked.

### 2. Create the tables and roles

With a database admin user, run the files in `src/server/db/migrations` in number order, once each.
They create two roles without a login, so give each one a login and put their addresses in `.env.local`:

```sql
alter role airport_app login password '<password>';
alter role airport_loader login password '<another password>';
```

### 3. Load the data

Run these in this order, because later loads need data from earlier ones.

```bash
npm run load:airports   # airports, states, cities
npm run load:gates      # gate counts
npm run load:routes     # traffic of each route, for all four questions
npm run load:delays     # delays, for questions 2 and 4
npm run load:runways    # runways, for question 2
```

The app's answers use only these loads, and they run only by hand. Run them again to get newer data. `load:routes`
reads the BTS T-100 Segment file and checks it against the BTS traffic API. More:
[Flight routes](docs/flight-routes.md), [Congestion data](docs/congestion-data.md).

`npm run load:traffic` saves the figures of the traffic API in `airport_traffic`, and on Vercel a job adds the new
months every Monday at 06:00 UTC (`vercel.json`). No answer reads that table now.

### 4. Start

```bash
npm run dev     # development, http://localhost:3000
npm run build   # production build
npm start       # run the production build
```

## Checks

```bash
npm run check   # types, unused code, module boundaries
npm test        # tests, with an in-memory database
```

GitHub Actions is set up to run both, plus `npm run build`, on every pull request and on pushes to `main`.

## Folders

| Folder | Contents |
|---|---|
| `src/app` | Pages and API routes |
| `src/front` | Components and features of the pages |
| `src/server/agent` | The agent, its instructions and its tools |
| `src/server/modules` | Business modules. `airports` has the data and the calculations, `conversations` the saved chats, `files` the files that the agent creates, `voice` spoken questions |
| `src/server/db` | Connection and migrations. Each module defines its tables in its `tables.ts` |
| `src/server/infra` | AI providers, API keys, cookies, file storage, document formats and the traffic API |
| `src/common` | Shared types, data and all screen texts (`messages/en.json`) |
| `scripts` | The data loaders, and the boundary check |
| `test` | All tests, in the same folders as the code they test |
| `docs` | [Architecture](docs/architecture.md), one page for each question, [database diagrams](docs/database.md), and research notes from before the build |

Photo credits: [src/front/photos/CREDITS.md](src/front/photos/CREDITS.md).
