# Lotus Wallet App

Flutter app with PETAL, QR, card simulator, AI. Simulator only —
PETAL is a simulator token, the card is a simulator card, no real
money, no chain.

## Run

```sh
cd apps/wallet_app
flutter pub get
flutter run
```

Start the simulator backend first (`pnpm dev:backend`) for live
data; without it the app shows the 2026-12-10 snapshot from the AI
app (310 PETAL, 120 Rewards, 15% rate, generation 9).

## What it does

- **PETAL balance + Rewards** (`lib/lotus_api.dart` talks to
  `GET /lotus` on the backend, falls back to the snapshot).
- **Card simulator** — limit 150 PETAL per spend, frozen state shown.
- **Spend / claim** — spend 40 PETAL (earns Rewards at the current
  rate), claim 100 Rewards points for 10 PETAL.
- **Lotus AI** — the concierge answer, read from the ledger
  (`GET /lotus/concierge`).
- **QR** — partner codes are base64 JSON payloads signed by
  `packages/tools`; decode and verify them with `decodeQrPayload` /
  `verifyPartnerCode` before redeeming in the simulator.
