# Lotus Backend — Lotus Core

Node.js backend with Lotus AI. Simulator only — no chain, no real
money, no outside calls, no keys.

In the AI app the hive mind *is* this backend: Lotus AI answers from
the ledger, routes transfers / approvals / rewards, and evolves Lotus
with the prompt seeds in `packages/tools`. This standalone version is
the same logic run locally (`src/lotus.js`, no dependencies).

## Run

```sh
pnpm dev:backend
# http://localhost:8080
```

## Endpoints

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/health` | Simulator health |
| GET | `/lotus` | Full Lotus state: balance, rewards, card, approvals, seeds, evolution log |
| GET | `/lotus/concierge` | Lotus AI in plain words, from the ledger |
| GET | `/lotus/seeds` | AI studio prompt seeds |
| POST | `/lotus/transfer` | Spend PETAL: `{ "amountPetal": 40, "label": "Coffee" }` — earns Rewards at the current rate, capped by the card simulator limit |
| POST | `/lotus/claim` | Claim Rewards: `{ "points": 100 }` — 10 points = 1 PETAL |
| POST | `/lotus/approve` | Decide an approval: `{ "id": "ap-…", "decision": "approved" }` |
| POST | `/lotus/evolve` | One evolution step: +10 PETAL drip, generation +1 |

## Rules

- PETAL is a simulator token. Spending earns Rewards at
  `rewardsRatePercent` (15% at push time).
- Rewards claim at 10 points = 1 PETAL.
- Card simulator limit is 150 PETAL per spend at push time.
- Approvals gate grants, rate changes, and card-limit changes.

## Config

Copy `.env.example` to `.env` if you want to change the port.
Leave everything as placeholders — the simulator never calls an
outside service.
