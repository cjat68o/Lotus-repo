# Lotus Contracts — PETAL + Rewards

Solidity contracts for PETAL and Rewards, plus a JavaScript mirror of
the ledger rules so the simulator can be tested without a chain.

> **Simulator only — do not deploy these contracts with real keys or
> real funds.** The `deploy` script refuses on purpose. In the AI app
> the hive enforces these rules itself; no chain is involved.

## Rules

- **PETAL** (`contracts/Petal.sol`): simulator token, card limit
  (150 PETAL per spend at push time), frozen state, admin grants.
- **Rewards** (`contracts/Rewards.sol`): spending PETAL earns Rewards
  points at `rewardsRatePercent` (15% at push time); claiming converts
  points back to PETAL at 10 points = 1 PETAL.

## Test the same rules in JavaScript

```sh
pnpm test:contracts
# runs packages/contracts/test/ledger.test.js against
# packages/contracts/src/ledger.js and apps/backend/src/lotus.js
```

The test replays the live snapshot: 310 PETAL, 120 Rewards points,
a 40 PETAL spend earning 6 Rewards, a 100-point claim for 10 PETAL,
and approving the pending "Rewards rate to 17%" approval.
