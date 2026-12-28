# Question 1: tool parameters and who provides them

> **Early research, written before the app was built.** [The design document](design.md) describes
> what was built. Main points below that are out of date:
>
> - The tools are built, but not as described here. There are no page settings, `toolsContext` or
>   confirmation tool: the model fills in every input from the chat.
> - `rankCandidates` takes `region` or `airports`, `minPassengers` (250,000 or more) and `rankBy`
>   (`addedPassengers` or `growth`). It does not take `states`, `maxPassengers`, `forecastYear` or
>   `limit`.
> - `checkDemand`, `checkGates` and `checkFinances` do not exist.

Design only; nothing here is built. Tools are described in [question-1.md](question-1.md).
SDK details were checked against the documentation installed with `ai` 7.1.21.

## 1. Who can provide a value

| Provider | Meaning | Use it for | In the Vercel AI SDK |
|---|---|---|---|
| **Agent** | The AI fills it in from what the user wrote | What the user is asking about | Tool `inputSchema` |
| **Client** | The user picks it on the page | Settings that stay the same between questions | `body` in `sendMessage` -> `callOptionsSchema` -> `prepareCall` -> `toolsContext` -> tool `contextSchema` |
| **Server** | Fixed in our code, or a secret | Scoring rules, limits, API keys | Constants or environment variables; `toolsContext` if a tool needs them passed in |
| **Another tool** | Result of an earlier step | Lists and checks the next step needs | Our code calls the function directly, or the agent reads the earlier result |
| **User confirmation** | The agent stops and asks | A choice only the user can make | A tool without `execute`; the page answers with `addToolOutput` |

Traffic, forecasts, gates and finances are **not parameters**. The tool gets them itself. If the agent supplied them, it could make them up.

## 2. Two rules

**Who wins when a value comes from two places**

> What the user says in chat > what is set on the page > our default

Each result returns `settingsUsed`, so the user sees which values applied.

**What the agent must never provide:** pass or fail limits, scoring rules, data, or API keys. If the agent could change them, the same question could get different answers.

## 3. Parameters used by several tools

| Parameter | Type | Provider | Default | Notes |
|---|---|---|---|---|
| `region` | One of our region names | Agent | None | "New England" becomes six states in our code, not in the AI |
| `states` | List of two-letter codes | Agent | None | Only if no region name fits |
| `airports` | List of codes or names, up to 10 | Agent | None | The agent passes what the user wrote; our code finds the code |
| `minPassengers` | Number, 10,000 or more | Client; agent if the user says it | 250,000 | **Proposed** |
| `forecastYear` | 2030 or 2035 | Agent | 2035 | Only if the user asks for another year |

## 4. Parameters by tool

### `findAirports`

| Parameter | Provider | Required? |
|---|---|---|
| `region` or `states` | Agent | One of them |
| `minPassengers` | Client or agent | No |
| `maxPassengers` | Agent | No; for "only smaller airports" |
| State list for each region | Server | Fixed |

### `checkDemand`

| Parameter | Provider | Required? |
|---|---|---|
| `airports` | Agent, or `findAirports` | Yes |
| `forecastYear` | Agent | No |
| Similar airports: same size group | Server | Fixed |
| Pass rule: above the middle for growth and seats filled | Server | Fixed |
| "Close" band | Server | **To decide** |

### `checkGates`

| Parameter | Provider | Required? |
|---|---|---|
| `airports` | Agent, or `findAirports` | Yes |
| Daytime hours | Server | **To decide**; must leave out the early morning, when overnight planes are parked |
| Months measured | Server | **To decide**; more than July |
| Share of gates that counts as "heavily used" | Server | **To decide** after measuring more airports |
| Runway length that counts | Server | 5,000 ft |

### `checkFinances`

| Parameter | Provider | Required? |
|---|---|---|
| `airports` | Agent, or `findAirports` | Yes |
| `year` | Agent | No; latest available |
| Pass rule: revenue covers costs and debt | Server | Fixed; source **not tested** |

### `rankCandidates`

| Parameter | Provider | Required? |
|---|---|---|
| `region`, `states` or `airports` | Agent | One of them |
| `minPassengers` | Client or agent | No |
| `maxPassengers` | Agent | No |
| `rankBy`: `addedPassengers` or `growthRate` | Client or agent | No; `addedPassengers` (**Proposed**) |
| `limit` | Agent | No; all matches, up to 20 |
| Results of the three checks | Another tool | Our code runs them; the agent does not pass them |
| Strong, possible or weak rule | Server | Fixed |

## 5. What the client provides

Only two settings on the page, to keep it simple:

| Control | Parameter | Default |
|---|---|---|
| Minimum airport size | `minPassengers` | 250,000 |
| Rank by: most added passengers / fastest growth | `rankBy` | Most added passengers |

The client also sends the chat messages. It never sends airport data or keys.

## 6. When to ask the user

| Case | What happens |
|---|---|
| Name fits several airports ("Portland": Maine or Oregon) | In a New England question, use Maine and say so. Otherwise ask. |
| No region given ("Which airports should expand?") | Use the whole US and say so |
| No minimum size given | Use the page setting and say so |

Asking is the exception. A normal chat reply is enough at first; the confirmation tool can come later.

## 7. How it works for the main question

User: *"Which airports in New England are strong candidates for terminal expansion?"*

| Step | Value | From |
|---|---|---|
| 1. Page sends the message and settings | `minPassengers: 250000`, `rankBy: addedPassengers` | Client |
| 2. Server checks the settings | Same | Server |
| 3. Agent calls `rankCandidates` | `region: "New England"` | Agent |
| 4. Tool finds the states and runs all checks | CT, ME, MA, NH, RI, VT; pass rules | Server |
| 5. Tool gets the data | Traffic, forecast, gates, finances | Our sources |
| 6. Agent explains the result | | Agent |

Follow-up: *"Show the fastest growing instead"*. The agent calls `rankCandidates` again with `rankBy: "growthRate"`, which wins over the page setting.

## 8. Example in the Vercel AI SDK

This example was type-checked and run once against a stand-in for Gemini. The page setting reached the tool, the chat request overrode it, and the page setting was not in the first request sent to the AI.

```ts
// Chosen on the page by the user
const settingsSchema = z.object({
  minPassengers: z.number().int().min(10_000).max(10_000_000).default(250_000),
  rankBy: z.enum(['addedPassengers', 'growthRate']).default('addedPassengers'),
});

const rankCandidates = tool({
  description: 'Judge and rank airports as terminal expansion candidates.',
  // Filled in by the agent, from the conversation
  inputSchema: z.object({
    region: z.enum(['New England']).optional(),
    minPassengers: z.number().int().min(10_000).optional().describe('Only if the user states a size in the chat.'),
    rankBy: z.enum(['addedPassengers', 'growthRate']).optional().describe('Only if the user asks for it in the chat.'),
  }),
  // Filled in by our server. The agent cannot see or change it.
  contextSchema: settingsSchema,
  execute: async (input, { context }) => {
    const minPassengers = input.minPassengers ?? context.minPassengers;
    const rankBy = input.rankBy ?? context.rankBy;
    return { settingsUsed: { minPassengers, rankBy } }; // results go here
  },
});

const agent = new ToolLoopAgent({
  model: google('gemini-3.8-flash'),
  tools: { rankCandidates },
  callOptionsSchema: settingsSchema,
  prepareCall: ({ options, ...settings }) => ({
    ...settings,
    toolsContext: { rankCandidates: options },
  }),
  toolsContext: { rankCandidates: settingsSchema.parse({}) },
});

// API route
export async function POST(request: Request) {
  const { messages, settings } = await request.json();
  return createAgentUIStreamResponse({
    agent,
    uiMessages: messages,
    options: settingsSchema.parse(settings ?? {}), // never trust the browser
  });
}
```

On the page:

```ts
sendMessage({ text: input }, { body: { settings: { minPassengers, rankBy } } });
```

**Note:** a tool's *result* does go to the AI. Returning `settingsUsed` is fine, but a tool must never return a key.

## 9. Still to decide

1. Default for `rankBy` and `minPassengers`.
2. Size of the "close" band.
3. Daytime hours, months measured, and what counts as "heavily used" gates.
