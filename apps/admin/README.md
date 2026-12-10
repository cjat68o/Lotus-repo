# Lotus Admin

React dashboard for approvals + AI studio. Simulator only.

## Run

```sh
pnpm dev:backend   # in one terminal — the simulator backend
pnpm dev:admin     # in another — Vite on http://localhost:5173
```

The Vite dev server proxies `/lotus` to the backend on port 8080.

## What it does

- **Overview** — PETAL balance, Rewards points and rate, card
  simulator limit, generation.
- **Approvals** — the queue from the live Lotus state (pending:
  two partner slots and "Rewards rate to 17%"). Approving applies
  the effect to the simulator ledger: grants add PETAL, rate changes
  update the rate, card-limit changes update the limit.
- **AI studio** — the five prompt seeds: Lotus concierge, Partner
  pitch, Ledger explainer, Weekly Lotus digest, Approval reviewer.
- **Evolution log** — what the hive has done to Lotus, and an
  "Evolve Lotus now" button (+10 PETAL drip, generation +1).
