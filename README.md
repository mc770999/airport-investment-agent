# Airport Investment Intelligence Agent

A chat that helps analysts find US airports where modernization is most likely to pay off through
added flight and passenger capacity. In the app it is called Airport Advisor.

**Status:** it answers question 1, "Which airports in New England are strong candidates for terminal
expansion?", and the same question for any other US region. Code calculates the score, and the AI explains it. Users can choose their own weights. How it
works: [docs/question-1.md](docs/question-1.md). It also answers question 2, "Compare LA and Santa Ana airport
congestion levels", for any two US airports with a known gate count, with real numbers first and then an estimated score
with weights you can change and that the chat remembers: [docs/question-2.md](docs/question-2.md),
and question 3, "What percentage of flights out of Anchorage are long haul?", for any one of them:
[docs/question-3.md](docs/question-3.md). And question 4,
"What is the unmet flight demand in SFO airport and why?", as an estimated range with clues why:
[docs/question-4.md](docs/question-4.md).

Built with Next.js, TypeScript, the Vercel AI SDK, Postgres and Drizzle.

## Run it

You need Node 22.13 or newer and a Postgres database (we use Supabase).

```bash
npm ci
cp .env.example .env.local
```

| Variable | Needed | Used for |
|---|---|---|
| `DATABASE_URL` | Yes | Saved conversations and airport traffic, as the `airport_app` user |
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
are deleted with their answer or conversation. Without the two variables the agent says it cannot save files.
For airport figures the agent only chooses a result, and the server fills in the file. Files that the AI writes itself are marked.

With a database admin user, run the files in `src/server/db/migrations` in number order, once each.
They create two roles without a login, so give each one a login and put their addresses in `.env.local`:

```sql
alter role airport_app login password '<password>';
alter role airport_loader login password '<another password>';
```

Then load the airports, their gates and the routes, in this order:

```bash
npm run load:airports
npm run load:gates
npm run load:routes
```

`load:routes` loads the traffic of each route from the BTS T-100 Segment file, and checks it against the BTS traffic
API. Questions 1, 3 and 4 need it. It runs only by hand. See [Flight routes](docs/flight-routes.md).

`npm run load:traffic` saves the figures of the traffic API in `airport_traffic`, and on Vercel a job adds the new
months every Monday at 06:00 UTC (`vercel.json`). No answer reads that table now.

`load:delays` and `load:runways` load the delays and runways. Question 2 needs them. Run
`load:routes` before `load:delays`. See [Congestion data](docs/congestion-data.md).

```bash
npm run load:delays
npm run load:runways
```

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
| `src/server/agent` | The agent, its instructions and the list of its tools |
| `src/server/modules` | Business modules. `airports` has the data and the score, `conversations` the saved chats, `files` the files that the agent creates, `voice` spoken questions |
| `src/server/db` | Connection and migrations. Each module defines its tables in its `tables.ts` |
| `src/server/infra` | AI providers, API keys, cookies, file storage, document formats and the traffic API |
| `src/common` | Shared types, data and all screen texts (`messages/en.json`) |
| `scripts` | Loading the traffic, and the boundary check |
| `test` | All tests, in the same folders as the code they test |
| `docs` | [Question 1](docs/question-1.md), [question 2](docs/question-2.md), [question 3](docs/question-3.md), [database diagrams](docs/database.md), and research notes from before the build |

Photo credits: [src/front/photos/CREDITS.md](src/front/photos/CREDITS.md).
