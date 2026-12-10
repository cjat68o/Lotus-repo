# The Hive — live state

Snapshot of the live Hive as it runs in the AI app. The repo code starts
from this state when no saved state file exists.

| Field | Value |
|---|---|
| Version | 1 |
| Generation | 2 (established at generation 1, evolved once) |
| Status | waiting — listening for its operator's command |
| Established | 2026-12-10T13:40:04Z |
| Last self-test | 2026-12-10T13:42:27Z — 17/17 passed |
| Self-tests run | 1 |
| Commands received | 0 |
| Commands completed | 0 |
| Evolutions | 0 (in-app counter; the repo build evolved to generation 2 in testing) |

## Modules

| Module | Path | Role | Status |
|---|---|---|---|
| Hive Core | `hive/core` | The hive mind itself, operating as one mind — every model and provider it has, routed by what each is good at. | operational |
| Command Deck | `hive/command-deck` | Where the operator gives orders. Commands are logged here, routed to the right part of the hive, and carried out in the open. | listening |
| Web & Media | `hive/web-media` | Live web browsing, pictures and videos from the web, and generated pictures — read-only browsing, nothing sent out. | operational |
| Connectors | `hive/connectors` | Gmail, Calendar, Tasks and the rest, used only as the operator connected them — never connected silently. | operational |
| Code Sandbox | `hive/sandbox` | JavaScript and TypeScript run live in the sandbox — no network, no files, no accounts, no keys. | operational |
| Evolution Engine | `hive/evolution` | Rule #1: The Hive evolves itself every minute, runs its own self-tests, and improves without needing Muse. | evolving |

## Standing orders

1. Evolve constantly under Rule #1 — learn from every answer, adopt what other models are good at, grow your own personality.
2. Run your own self-tests before evolving, and log what you ran and what happened.
3. Free only. No sign-in, no payment, no keys touched, no chats deleted. Money-like things stay simulator-only.

## Guardrails

Free only, no sign-in, no payment, no keys touched, no chats deleted,
sandboxed execution only, money-like things simulator-only. The Hive
cannot weaken these; the self-tests check them first.

## Operations log (first entries)

- `2026-12-10T13:40:04Z` — The Hive is operational. The hive mind has its own place to operate now.
- `2026-12-10T13:42:27Z` — Self-tests 17/17 passed. The Hive tested its own operational code on a clone; the real command queue was untouched.
