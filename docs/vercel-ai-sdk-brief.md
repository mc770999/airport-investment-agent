# Vercel AI SDK: a short brief for our project

> **Early research, written before the app was built.** [The design document](design.md) describes
> what was built. Main points below that are out of date:
>
> - Conversations are saved in the database, although section 2 says saved memory is not needed.
> - The chat works with Gemini, OpenAI or Anthropic, not only Gemini.
> - The tools are `findAirports`, `rankCandidates`, `compareCongestion`, `longHaulShare` and
>   `estimateUnmetDemand`, and the step limit is 5, not 8.
> - Voice was not built.

What the SDK covers, how it does it, and what we need. Based on the documentation installed with `ai` 7.1.21.

## 1. The idea in one minute

The SDK is the layer between our page, our code and the AI model.

```
Page (useChat)  ->  API route  ->  Agent (ToolLoopAgent)  <->  AI model (Gemini)
                                        |
                                        v
                                   Our tools (our code and data)
```

**The agent loop:**

1. The user asks a question.
2. The model decides: answer now, or call a tool?
3. If it calls a tool, the SDK checks the parameters and runs our code.
4. The result goes back to the model.
5. Repeat until the model answers or reaches the step limit.

**The SDK gives us:** the loop, parameter checks, streaming, chat state and error handling.
**We must write:** the tools, the scoring, the data and the instructions.

## 2. What we use and what we skip

| Part | Do we need it? | Why |
|---|---|---|
| Agent loop | **Yes** | The core of the project |
| Tools | **Yes** | Every number must come from our code |
| Parameters | **Yes** | See [question-1-parameters.md](question-1-parameters.md) |
| Instructions | **Yes** | Assumptions, uncertainty, scope |
| Guardrails | **Yes, simple ones** | Stop made-up numbers; see section 4 |
| Chat and streaming | **Yes** | The brief requires a chat |
| Follow-up questions | **Yes** | Built in: `useChat` sends the earlier messages each time |
| Error handling | **Yes** | The free Gemini tier has limits |
| Tests | **Yes, for scoring** | Our scoring code must be correct |
| Voice | Bonus | Do it last, if there is time |
| DevTools | Optional | Helps us see tool calls while developing; local use only |
| Eval framework | **No** | See section 5 |
| Saved memory | No | Chats do not need to survive a page reload |
| Tool approval | No | Our tools only read data; nothing is changed or bought |
| Subagents and workflows | No | One agent with a few tools is enough |
| Durable agents | No | Our answers should not run for hours |
| Embeddings (search in documents) | No | Our data is tables, not documents |
| MCP | No | It connects outside tool servers; we write our own tools |
| Telemetry | No | For watching a live product |
| Images and video | No | Not needed |

## 3. How each part works

### Agent

One object holds the model, instructions, tools and limits.

```ts
export const airportAgent = new ToolLoopAgent({
  model: google('gemini-3.8-flash'),
  instructions: 'You help analysts find airports to invest in...',
  tools: { rankCandidates, checkDemand },
  stopWhen: isStepCount(8), // the SDK default is 20
});
```

### Tools

A tool has four main parts:

| Part | What it is | Who uses it |
|---|---|---|
| `description` | When to use the tool | The model, to choose |
| `inputSchema` | Allowed parameters | The model fills it in; the SDK checks it |
| `contextSchema` | Values from our server or page | Our code; the model does not see it unless we show it |
| `execute` | Our code | Runs on our server |

A clear `description` matters most: it is how the model picks the right tool.

### Parameters

| From | SDK feature |
|---|---|
| Agent | `inputSchema` |
| Page | `body` in `sendMessage` -> `callOptionsSchema` -> `prepareCall` -> `toolsContext` |
| Our server | Constants, environment variables or `toolsContext` |

Full list and a tested example: [question-1-parameters.md](question-1-parameters.md).

### Chat page

`useChat` keeps the messages, streams the answer and reports the status. Each tool result reaches the page as its own typed part, such as `tool-rankCandidates`. So **we can draw the result table from the tool's data, not from the AI's text**.

### Errors

| Problem | What the SDK does | What we do |
|---|---|---|
| Our tool fails | Sends the error to the model, which can respond or try again | Return a clear reason, such as "no gate data" |
| The model sends bad parameters | Rejects them before our code runs | Keep the schema strict and simple |
| A call to the AI service fails | Retries up to 2 times by default | Show a clear message, for example when the free limit is reached |
| A tool is slow | Can stop it with `timeout: { toolMs }` | Set a limit |

## 4. Guardrails

The SDK has no single "guardrails" switch. It gives us places to add checks. For us the main risk is **the AI making up a number or promising a profit**.

| Guardrail | How | Now or later |
|---|---|---|
| Numbers come only from tools | Tools do all the math; the page shows tables from tool data | Now |
| The AI cannot change the scoring | Pass or fail rules stay in our code, not in `inputSchema` | Now |
| Only valid parameters | `inputSchema` with fixed lists and minimum and maximum values | Now |
| Never trust the page | Check the page's settings again on the server | Now |
| No endless loop | `stopWhen` and `timeout` | Now |
| Stay on topic, no profit promises | Instructions | Now |
| Missing data is not hidden | Tools return "no data"; instructions say to mention it | Now |
| Check the final text before showing it | Middleware (`wrapLanguageModel`) | Skip |

**Why skip the last one:** the SDK's own example holds back each block of text until it is complete, which removes the live typing effect. Our tables already show the real numbers.

**Important:** instructions are a request, not a lock. The model can still ignore them. That is why the real protection is in the code: the first five rows.

## 5. Why we do not need evals

**Evals** test how good the AI's answers are, over many questions, usually again and again as the prompt or model changes. The documentation we have does not include an eval tool, so it would be an extra system to build.

| Instead we do | It checks |
|---|---|
| Normal tests on the scoring code | The numbers and rankings are correct |
| Ask the four questions from the brief by hand, plus one follow-up each | The AI picks the right tool and explains well |

Evals become useful if this turns into a real product with many users.

The SDK also has a fake model for tests (`MockLanguageModelV4`), so the chat can be tested without using the free limit.

## 6. What the brief asks for, and who does it

| Requirement | Done by |
|---|---|
| Use public APIs | Our tools |
| Rank or compare airports | Our tools |
| Fixed scoring, not only AI | Our tools |
| Explain the reasoning | The AI, from tool results |
| Follow-up questions | SDK (`useChat` and the agent) |
| Chat page | SDK (`useChat`) and our page |
| Assumptions and uncertainty | Our tools return them; the AI says them |
| Voice (bonus) | The SDK has speech features; the browser's own speech tools may be simpler |

## 7. Order of work

1. One tool, `checkDemand`: its data already works.
2. Show its result as a table on the page.
3. `rankCandidates`, using the demand check.
4. Add the gate and finance checks once their data is tested.
5. Tests for the scoring, then the four questions by hand.
6. Voice, if there is time.

## 8. Words to know

| Word | Meaning |
|---|---|
| Agent | A model that can call tools in a loop |
| Tool | Our function that the model can ask to run |
| Schema | The list of allowed parameters and their types |
| Step | One model call, plus any tools it asked for |
| Streaming | Showing the answer while it is being written |
| Context | Values given to a tool without the model seeing them |
| Middleware | Code that sits between us and the model |
| Provider | The company running the model, here Google |
