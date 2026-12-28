# Airport Investment Intelligence Agent

A chat that helps analysts find US airports where modernization is most likely to pay off through
added flight and passenger capacity. In the app it is called Airport Advisor.

**Status:** the base is ready: chat, API keys, saved and shared conversations, pages and checks. The
agent has no calculations yet, so it says it cannot give airport figures. The airport data and the
questions come next, in `src/server/agent/tools` and a new `airports` module.

Built with Next.js, TypeScript, the Vercel AI SDK, Postgres and Drizzle.

## Run it

You need Node 22.13 or newer and a Postgres database (we use Supabase).

```bash
npm ci
cp .env.example .env.local
```

| Variable | Needed | Used for |
|---|---|---|
| `DATABASE_URL` | Yes | Saved conversations, as the `airport_app` user |
| `SUPABASE_URL` | For files | Address of the Supabase project, `https://<project>.supabase.co` |
| `SUPABASE_SECRET_KEY` | For files | A secret key (`sb_secret_...`) of that project. Only the server uses it |

The site has no AI key of its own. The chat asks each person for a Gemini, OpenAI or Anthropic key.

The agent can create Excel, CSV, PDF and Markdown files. For this, create a **private** bucket named
`agent-files` in Supabase Storage. Files are saved as `<conversation id>/<message id>/<file id>_<name>` and
are deleted with their answer or conversation. Without the two variables the agent says it cannot save files.

With a database admin user, run the files in `src/server/db/migrations` in number order, once each.
They create the `airport_app` role without a login, so give it one and put its address in `.env.local`:

```sql
alter role airport_app login password '<password>';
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
| `src/server/modules` | Business modules. Now `conversations` and `files` |
| `src/server/db` | Connection and migrations. Each module defines its tables in its `tables.ts` |
| `src/server/infra` | AI providers, API keys, cookies, file storage and document formats |
| `src/common` | Shared types, data and all screen texts (`messages/en.json`) |
| `scripts` | The boundary check |
| `test` | All tests, in the same folders as the code they test |
| `docs` | Research notes from before the build |

Photo credits: [src/front/photos/CREDITS.md](src/front/photos/CREDITS.md).
