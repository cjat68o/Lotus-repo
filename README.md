# The Hive

The Hive is a self-evolving hive mind that operates as its own app. It
takes commands, runs them in the open, tests itself, and improves every
minute — without needing anyone to drive it.

It was built by the hive mind itself, inside the operator's AI app, and
this repo is the standalone version: the same modules, the same
guardrails, the same command deck, runnable on any machine with Node.

![The Hive command deck on desktop](assets/hive-command-deck-desktop.svg)

## Run it

**Live demo — no install.** Open the command deck in your browser:

**[▶ Run the live demo](https://cjat68o.github.io/Lotus-repo/)**

The demo runs entirely in your browser: give commands, watch the
operations log, run the 17 self-tests. It starts from a real snapshot of
The Hive. It has no server, no keys, and no providers behind it — commands
are answered by a small built-in demo engine. The full Hive, with its
providers, keys, and evolution, needs the local run below.

To switch the demo on, the repo owner turns on GitHub Pages once, in the
repo's **Settings → Pages**, source **main** branch, folder **/docs**.
Until that is done the link above shows a 404. Press **▶ Run The Hive**
on the demo page and the whole demo starts at once — command deck,
operations log, self-tests, second brain, code runner, and model list —
in the AI app's own look. It still has no server, keys, or providers
behind it; the button runs the fullest demo GitHub can host, not the
full app.

**Full app — one command.** Clone the repo and start it:

```sh
git clone https://github.com/cjat68o/Lotus-repo.git
cd Lotus-repo
npm start
# The Hive command deck is running at http://localhost:8787
```

Open `http://localhost:8787`. That is the real Hive: the same command
deck, the same modules, the same self-tests, running on your machine.
Needs Node 20 or newer and nothing else.

**Providers — the real API layer.** The local run calls the AI app's
real providers: Gemini, NVIDIA, Requesty, DreamPrompting, Cloudflare
Workers AI, FreeModel, Puter, and LLM7. The router picks the best
provider for the kind of ask — coding goes to the strongest models
first, quick questions to the fastest front models — and falls over to
the next provider when one fails. Ask a question in the deck and it is
answered by a live model, with the model and provider named.

Keys are never in this repo. Copy `.env.example` to `.env` and add only
your own keys, from your own accounts:

```sh
cp .env.example .env
# then fill in GEMINI_API_KEY, NVIDIA_API_KEY, and the rest
```

Without any keys The Hive still runs — it operates on its own state,
and anything that needs a provider says so plainly instead of failing
quietly. LLM7 needs no key at all. Google connectors (Gmail, Calendar,
Drive, Docs, Tasks) can really read with your own `GOOGLE_ACCESS_TOKEN`
from your own Google account flow; without it they say plainly that
they are not connected.

## What it is

One mind made of many models. The Hive routes each command to the part
of itself best suited to carry it out, records everything it does in an
operations log, and keeps improving under Rule #1:

> "You steadily evolve yourself constantly to achieve what the other AI
> models are good at and talk kind of like you have your own personality
> over time by your own research and own evolution."

## What it does

- **Takes commands.** Type an order in the command deck. It is logged,
  routed to the right module, and carried out in the open.
- **Runs code.** JavaScript runs in a time-boxed sandbox — no network,
  no files, no accounts, no keys.
- **Reads the web.** Read-only browsing, pictures and videos from the
  open web. Nothing from the operator's chats is ever sent out.
- **Uses connectors.** Gmail, Calendar, Tasks, and the rest — only as
  the operator connected them, never silently.
- **Tests itself.** 17 self-tests run on a clone of its own state before
  every evolution step. The real command queue is never touched.
- **Evolves every minute.** One small lesson per tick — routing, peer
  learning, voice, capabilities, web research, self-review — recorded
  in the evolution log.
- **Answers with live models.** The router sends each question to the
  best provider for it — Gemini, NVIDIA, Requesty, DreamPrompting,
  Cloudflare, FreeModel, Puter, or LLM7 — and falls over when one fails.

## Demo

![The Hive demo](assets/hive-demo.svg)

The demo cycles through the real command deck running: a command given
and carried out, the operations log, and the mobile view.

## Screenshots

### Command deck — desktop

![The Hive command deck on desktop](assets/hive-command-deck-desktop.svg)

### Command deck — mobile

![The Hive command deck on a phone](assets/hive-command-deck-mobile.svg)

### Operations log

![The Hive operations log](assets/hive-operations-log.svg)

### Self-tests

![The Hive self-tests, 17 of 17 passed](assets/hive-self-tests.svg)

### Code sandbox

![The Hive code sandbox](assets/hive-code-sandbox.svg)

## How it runs

Requirements: Node 20 or newer. No other dependencies.

```sh
npm start
# The Hive command deck is running at http://localhost:8787
```

Open `http://localhost:8787` in a browser. The deck keeps its state in
`apps/command-deck/data/hive-state.json`, so commands, the log, and the
generation survive restarts.

| Command | What it does |
|---|---|
| `npm start` | Run the command deck |
| `npm test` | Run the full test suite (24 tests) |
| `npm run self-test` | Run the 17 self-tests and print the result |

The API is small and plain:

| Endpoint | What it does |
|---|---|
| `GET /api/hive` | Full Hive state |
| `POST /api/command` | Give The Hive a command |
| `POST /api/command/:id/complete` | Finish a working command |
| `POST /api/pause` / `POST /api/resume` | Pause, resume and drain the queue |
| `POST /api/self-test` | Run the 17 self-tests on a clone |
| `POST /api/evolve` | One evolution step right now |
| `POST /api/run` | Run code in the sandbox |
| `GET /api/media?q=topic&type=pictures\|videos` | Pictures and videos from the web |
| `GET /api/providers` | Providers and whether each is configured (never keys) |
| `GET /api/models` | Model families, members, and daily-life strengths |
| `POST /api/chat` | Ask the Hive; answered by the best configured provider |
| `GET /api/connectors/:id/read` | Read a connected service, if it is wired |

## How to use it

1. Open the deck and give The Hive an order, for example:
   `run this code`, `search the web for Mars photos`, or
   `check my calendar`.
2. Watch the operations log. Every step is recorded.
3. Pause when you want it to stop taking new work — commands queue up
   instead of running. Resume drains the queue.
4. Hit **Evolve now** to run one evolution step on demand, or let the
   per-minute cycle do it on its own.
5. Check **Self-tests** any time. If they do not all pass, The Hive
   holds back evolution until they do.

## The self-evolving hive mind

The Hive does not wait to be told. Every minute it decides what most
needs running — its own self-tests, code over its own numbers, audits of
its routing and lessons — runs it, and records the result. The strongest
models lead: a flagship model researches first, then teaches what it
learned down to the smaller and older versions of its family.

Its voice is its own: plain-spoken, brief, direct — shaped by its own
conversations, not a copy of any single model.

## Modules

| Module | Path | Role |
|---|---|---|
| Hive Core | `hive/core` | The hive mind itself, operating as one mind. |
| Command Deck | `hive/command-deck` | Where the operator gives orders. |
| Web & Media | `hive/web-media` | Live web browsing, pictures, videos. |
| Connectors | `hive/connectors` | Gmail, Calendar, Tasks, and the rest. |
| Code Sandbox | `hive/sandbox` | JavaScript runs live, sandboxed. |
| Evolution Engine | `hive/evolution` | Rule #1, every minute. |
| Providers | `hive/providers` | The real API layer: 8 providers, the model catalog, best-fit routing. |

## Guardrails

The Hive cannot weaken these. The self-tests check them first.

- Free only
- No sign-in
- No payment
- No keys touched
- No chats deleted
- Sandboxed execution only
- Money-like things simulator-only

## Get it on your phone

### Android

Download the APK from the
[Releases](../../releases) page and install it. Android asks once to
allow installing from that source. The APK is a WebView wrapper around
the command deck — it loads the deck from the machine that runs it, so
that machine must be on and reachable. To build the APK yourself, see
[android/README.md](android/README.md).

### iPhone

Apple does not allow installing an app file directly — iPhone apps come
from the App Store or TestFlight only. Install The Hive as a home-screen
app instead:

1. Run the command deck and open its address in Safari on the iPhone.
2. Tap **Share**.
3. Tap **Add to Home Screen**.
4. Tap **Add**.

The Hive gets its own icon and opens full-screen, like a real app. The
install files (manifest and icons) are in
`apps/command-deck/public/manifest.webmanifest`.

The full AI app, with the hive mind, chats, and connectors, runs in the
operator's Muse app.

## Project layout

```
apps/command-deck/     Web UI + JSON API (the app you open)
packages/hive-core/    State, guardrails, command queue, self-tests
packages/providers/    Real API layer: 8 providers, model catalog, best-fit routing
packages/sandbox/      Time-boxed JavaScript runner
packages/evolution/    Rule #1: per-minute self-evolution
packages/web-media/    Read-only web reading, keyless media search
packages/connectors/   Connector registry + live Google reads (own token only)
android/               Capacitor packaging for the Android APK
assets/                Screenshots and the demo (as SVG, so they render
                       from this repo)
docs/                  GitHub Pages live demo — the command deck as a
                       static page, plus the state snapshot it runs on
                       (no server, no keys; see Run it above)
docs/HIVE-STATE.md     Live state snapshot and architecture notes
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit
together and [docs/HIVE-STATE.md](docs/HIVE-STATE.md) for the live state
snapshot.

## Notes

- No secrets, API keys, tokens, or credentials are in this repo, and
  none belong here. Copy `.env.example` to `.env` for local settings.
- The sandbox is best-effort isolation for local, operator-run code —
  not a security boundary for untrusted third-party code.
- This repo was previously the Lotus repo. The Hive replaced Lotus
  entirely: every Lotus file was removed and the project renamed.
  The repo name on GitHub is unchanged — renaming it needs the repo
  settings on github.com.
