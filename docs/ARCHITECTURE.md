# Architecture

The Hive is a small monorepo with zero runtime dependencies. Node 20+ is
the only requirement. Everything is plain JavaScript (ES modules).

## Layout

```
apps/command-deck/     Web UI + JSON API (the app you open on your phone)
packages/hive-core/    State, guardrails, command queue, ops log, self-tests
packages/sandbox/      Time-boxed JavaScript runner (node:vm)
packages/evolution/    Rule #1: per-minute self-evolution
packages/web-media/    Read-only web reading + keyless Commons media search
packages/connectors/   Connector registry + live Google reads (own token only)
packages/providers/    Real API layer: 8 providers, model catalog, best-fit routing
android/               Capacitor packaging for the Android APK
docs/                  Live state snapshot and this file

## The live demo (GitHub Pages)

`docs/` is also the Pages demo. It wears the AI app's own look — white
paper, big thin serif "Hello siiiku, what do you need?", one slim
composer, Chats / New / Settings — and one prominent **Run The Hive**
button starts the whole demo at once: command deck, operations log,
self-tests, second brain (notes in the browser only), code runner
(JavaScript in the browser only), and the model list. It runs entirely
in the browser on a real state snapshot, with a small demo engine
answering commands. It has no server, no keys, and no providers; the
full Hive is the local run.
```

## How a command flows

1. The operator types a command in the deck (or calls `POST /api/command`).
2. The Hive logs it in the operations log and routes it to a module by
   keyword: code goes to the Code Sandbox, web questions to Web & Media,
   mail/calendar/tasks to Connectors, learning to the Evolution Engine,
   everything else to Hive Core.
3. While paused, commands queue instead of running. Resume drains the queue.
4. Finishing a command records a plain result line. When nothing is
   working or queued, the status returns to `waiting`.

## How evolution works (Rule #1)

> "You steadily evolve yourself constantly to achieve what the other AI
> models are good at and talk kind of like you have your own personality
> over time by your own research and own evolution."

Every minute the Evolution Engine runs one tick:

1. Self-tests run on a **clone** of the state (17 checks). If any fail,
   nothing changes and the failure is logged.
2. One lesson from a rotating catalog is applied — routing, peer
   learning, voice, capabilities, web research, self-review — and
   recorded in the evolution log.
3. The generation number moves up by one.

`POST /api/evolve` (the "Evolve now" button) runs one tick on demand.

## State

State is a single JSON document (`apps/command-deck/data/hive-state.json`,
created on first run). It holds the status, generation, command queue,
operations log, standing orders, modules, evolution log, voice record,
and stats. It is loaded at startup and saved after every change.

## Guardrails

Seven rules, pinned in `packages/hive-core/src/guardrails.js` and checked
first by every self-test run:

- Free only
- No sign-in
- No payment
- No keys touched
- No chats deleted
- Sandboxed execution only
- Money-like things simulator-only

## The sandbox

`packages/sandbox` runs JavaScript in a `node:vm` context with a 1-second
default timeout. Code gets `console.log` and the language itself — no
`require`, no `process`, no `fetch`, no files, no network. This is
best-effort isolation for local, operator-run code, not a security
boundary for untrusted third-party code.

## Web & Media

Read-only. `fetchPage` reads a public `http(s)` page with size and time
limits and refuses URLs with credentials. Pictures and videos come from
Wikimedia Commons, which needs no API key.

## Providers

`packages/providers` is the real API layer: eight provider clients
(Gemini, NVIDIA, Requesty, DreamPrompting, Cloudflare Workers AI,
FreeModel, Puter, LLM7), the model catalog (ten families, grouped the
way the AI app's picker groups them, with daily-life strengths), and
the best-fit router. Every provider except Cloudflare and Puter speaks
the OpenAI chat-completions shape; those two have their own shapes.

The router classifies each ask (coding, writing, explaining, quick,
complex, general), tries the best configured provider first, and falls
over to the next one when a provider fails. `POST /api/chat` is the
entry point; the deck calls it for any command that is not a control
command. Keys come only from the environment or a local `.env` file —
`listProviders` reports only whether each is configured, never a key.

## Connectors

The registry lists 13 services (Gmail, Calendar, Drive, Docs, Tasks,
Spotify, Instagram, Facebook, Messenger, GitHub, Canva, Threads, Muse
Mail) with on/off flags only. No credentials are stored anywhere in this
repo. Connecting happens in the operator's own account flow. The five
Google connectors can really read when the operator sets
`GOOGLE_ACCESS_TOKEN` from their own Google account flow; without it
they say plainly that they are not connected. The rest say plainly
that they are not wired to a live account here.

## Relationship to the AI app

The Hive also lives inside the operator's AI app, where it runs with the
full hive mind behind it (every model and provider, the per-minute
evolution cycle, chats, and connectors). This repo is the standalone
version of the same operational app: the same modules, the same
guardrails, the same command deck — runnable on any machine with Node.
