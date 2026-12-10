# Lotus Monorepo

Everything you need to run Lotus: smart contracts, backend, mobile app, admin dashboard, tools, and AI.

> **Simulator only — no chain, no real money.** This repo is a standalone,
> runnable simulation of Lotus as rebuilt by the hive mind in the AI app
> (AI app v60, 2026-12-10). PETAL is a simulator token, Rewards are simulator
> points, the card is a simulator card, and partner codes are signed locally
> for demonstration. Nothing here deploys a contract, moves real funds, or
> needs a real key. See `docs/LOTUS-STATE.md` for the live snapshot this
> push was built from.

## Structure

- `apps/backend` — Node.js backend with Lotus AI (Lotus Core). In this
  standalone repo the hive mind is replaced by a local Lotus AI module:
  it answers from the ledger, routes transfers/approvals/rewards, and
  evolves Lotus with the prompt seeds in `packages/tools`.
- `apps/wallet_app` — Flutter app with PETAL, QR, card simulator, AI
- `apps/admin` — React dashboard for approvals + AI studio
- `packages/contracts` — Solidity contracts (PETAL + Rewards), plus a
  JavaScript mirror of the ledger rules so the simulator can be tested
  without a chain
- `packages/tools` — Partner QR signer + prompt seeds

## The AI-app Lotus takeover

On 2026-12-10 the AI app's hive mind took over this repo (which was
scaffold-only: README, `package.json`, `pnpm-workspace.yaml`, and CI
workflows, no `apps/` or `packages/` code) and rebuilt Lotus in its own
image inside the app:

- **Lotus Core** (`apps/backend`) — the hive mind *is* the backend and
  Lotus AI, answering and routing as one mind.
- **PETAL Wallet** (`apps/wallet_app`) — PETAL balance, card simulator,
  partner codes, and the hive as its AI.
- **Hive Admin** (`apps/admin`) — approvals queue and the AI studio's
  prompt seeds, tended by the hive.
- **PETAL + Rewards Ledger** (`packages/contracts`) — the Solidity
  contracts re-expressed as ledger rules the hive enforces itself.
  Simulator only.
- **Partner Tools** (`packages/tools`) — partner QR signer and prompt
  seeds, run by the hive.

Live state at push time (2026-12-10, from the AI app's `getLotus`):
generation 9, 310 PETAL, 120 Rewards points, 15% rewards rate, card
limit 150 PETAL. Full snapshot: `docs/LOTUS-STATE.md`.

That in-app Lotus keeps evolving under the app's Rule #1. This repo is
the standalone, pushable form of the same Lotus — same modules, same
ledger rules, same prompt seeds — so it can be run, tested, and developed
outside the app. No GitHub push was made from the app itself; this push
was made at the owner's explicit request on 2026-12-10.

## Setup

### 1. Install tools

- Node.js 20+, pnpm 9+
- Flutter 3.24+
- GitHub Codespaces or mobile IDE

### 2. Install dependencies

```sh
pnpm install
```

### 3. Run the simulator backend

```sh
pnpm dev:backend
# Lotus Core simulator on http://localhost:8080
# GET /lotus — balance, rewards, card, approvals, seeds, evolution log
```

No `.env` values are needed for the simulator. If you copy
`apps/backend/.env.example` to `.env`, leave everything as the
placeholders — the simulator never calls an outside service.

### 4. Deploy contracts

Simulator only — **do not deploy these contracts with real keys or
real funds.** The Solidity in `packages/contracts` is a reference
implementation of the PETAL/Rewards ledger rules. The simulator tests
the same rules in JavaScript:

```sh
pnpm build:contracts && pnpm test:contracts
```

If you ever deploy for real, that is a separate, deliberate step:
fill `packages/contracts/.env` from its `.env.example`, and only then
run `pnpm --filter lotus-contracts run deploy`.

### 5. Start backend

```sh
pnpm dev:backend
```

### 6. Run admin dashboard

```sh
pnpm dev:admin
```

### 7. Run Flutter app

```sh
cd apps/wallet_app
flutter pub get
flutter run
```

## Push to GitHub

- Create repo: lotus-monorepo
- git init && git add . && git commit -m "init"
- git remote add origin https://github.com/YOUR_USERNAME/lotus-monorepo.git
- git push -u origin main
