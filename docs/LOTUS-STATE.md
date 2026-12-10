# Lotus state at push time

Snapshot from the AI app (`ai-app`, live v60), action `getLotus`,
taken 2026-12-10T12:31:16Z. This is the state the standalone monorepo
in this push was built from. The app keeps evolving Lotus on its own
under Rule #1, so the app's live state will move on from here — this
file is the frozen snapshot, not a live sync.

- **Taken over:** 2026-12-10T12:22:02Z — the hive rebuilt Lotus from the
  repo's description, in its own image.
- **Generation:** 9
- **Balance:** 310 PETAL (simulator)
- **Rewards:** 120 points, rate 15%
- **Card:** Lotus card · simulator, limit 150 PETAL, not frozen
- **Partner codes:** none yet (0 signed)

## Transactions

| When | Kind | Label | PETAL |
| --- | --- | --- | --- |
| 2026-12-10 12:22:02Z | grant | Hive takeover grant — Lotus rebuilt in the hive's image | +250 |
| 2026-12-10 12:30:45Z | approval | Rewards drip: +50 PETAL | +50 |
| 2026-12-10 12:31:07Z | evolution | Evolution rewards drip | +10 |

## Approvals

Approved:

- Rewards drip: +50 PETAL (`petal_grant`)
- Raise rewards rate to 15% (`rewards_boost`)
- Card simulator limit: 150 PETAL (`card_limit`)

Pending at snapshot:

- Open a partner slot (×2)
- Rewards rate to 17% (`rewards_boost`)

## Prompt seeds (AI studio)

- Lotus concierge — "You are Lotus AI, run by the hive mind. Explain
  my PETAL balance, rewards, and card simulator in plain words, and
  suggest one smart next move."
- Partner pitch — "Draft a short pitch for a partner joining Lotus:
  PETAL rewards, signed partner codes, and an AI that keeps evolving
  itself."
- Ledger explainer — "Explain the PETAL and Rewards ledger rules like
  I'm new: how PETAL moves, how rewards points are earned and claimed,
  and what approvals do."
- Weekly Lotus digest — "Give me a weekly Lotus digest: balance,
  rewards, recent PETAL moves, pending approvals, and one suggestion
  for what Lotus should evolve next."
- Approval reviewer — "Review my pending Lotus approvals. For each
  one, argue for and against in two lines, then give your pick as the
  hive mind."

## Evolution log (at snapshot)

1. Hive took over Lotus-repo
2. Rewards drip from evolution
3. Lotus studied its ledger
4. AI studio seed: approval reviewer
5. Lotus proposed a partner slot
6. Lotus proposed a rewards tune-up
7. Lotus learned a concierge seed
8. Lotus proposed a partner slot (again)

Full machine-readable snapshot: `apps/backend/src/state.json`.
