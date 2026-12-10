/**
 * Lotus Core — the ledger and Lotus AI, simulator only.
 *
 * In the AI app the hive mind IS this backend: it answers from the
 * ledger, routes transfers / approvals / rewards, and evolves Lotus
 * with the prompt seeds in packages/tools. This standalone module is
 * the same logic, run locally with no outside calls and no keys.
 *
 * Rules (mirror packages/contracts/src/ledger.js and the Solidity):
 *  - PETAL is a simulator token. Balance starts at the takeover grant.
 *  - Spending PETAL earns Rewards points at rewardsRatePercent.
 *  - Rewards points can be claimed back as PETAL at 10 points = 1 PETAL.
 *  - The card simulator has a per-spend limit (card.limitPetal).
 *  - Approvals gate grants, rate changes, and card-limit changes.
 *  - Evolution drips PETAL and adds prompt seeds / approvals.
 */
'use strict';

const { PROMPT_SEEDS } = require('../../../packages/tools/src/prompt-seeds');

const INITIAL_STATE = {
  balancePetal: 310,
  rewardsPoints: 120,
  rewardsRatePercent: 15,
  card: { label: 'Lotus card · simulator', limitPetal: 150, frozen: false },
  generation: 9,
  version: 1,
  takenOverAt: '2026-12-10T12:22:02.442Z',
  transactions: [
    { id: 'tx-mxhj18ei-1', kind: 'grant', label: 'Hive takeover grant — Lotus rebuilt in the hive\'s image', amountPetal: 250, at: '2026-12-10T12:22:02.442Z' },
    { id: 'tx-mxhjcgbp-1', kind: 'approval', label: 'Rewards drip: +50 PETAL', amountPetal: 50, at: '2026-12-10T12:30:45.925Z' },
    { id: 'tx-mxhjcwtq-4', kind: 'evolution', label: 'Evolution rewards drip', amountPetal: 10, at: '2026-12-10T12:31:07.310Z' },
  ],
  approvals: [
    { id: 'ap-mxhj18ei-2', title: 'Rewards drip: +50 PETAL', amount: 50, effect: 'petal_grant', status: 'approved', detail: 'The hive proposes a one-time Rewards drip into the simulator wallet to keep Lotus moving while it evolves.', at: '2026-12-10T12:22:02.442Z', decidedAt: '2026-12-10T12:30:45.925Z' },
    { id: 'ap-mxhj18ei-3', title: 'Raise rewards rate to 15%', amount: 15, effect: 'rewards_boost', status: 'approved', detail: 'PETAL spends earn Rewards points back. The hive wants to raise the rate from 10% to 15% and watch what it does to the ledger.', at: '2026-12-10T12:22:02.442Z', decidedAt: '2026-12-10T12:30:46.953Z' },
    { id: 'ap-mxhj18ei-4', title: 'Card simulator limit: 150 PETAL', amount: 150, effect: 'card_limit', status: 'approved', detail: 'Raise the card simulator\'s per-spend limit from 100 to 150 PETAL. Simulator only, nothing real moves.', at: '2026-12-10T12:22:02.442Z', decidedAt: '2026-12-10T12:30:47.993Z' },
    { id: 'ap-mxhjcu9c-2', title: 'Open a partner slot', amount: 0, effect: 'none', status: 'pending', detail: 'Let the hive sign partner codes for a new partner in the simulator. Approving just records the slot — codes are signed in Partner Tools.', at: '2026-12-10T12:31:03.984Z', decidedAt: null },
    { id: 'ap-mxhjd3f4-9', title: 'Rewards rate to 17%', amount: 17, effect: 'rewards_boost', status: 'pending', detail: 'A small rewards tune-up from the hive\'s own evolution. Simulator ledger only.', at: '2026-12-10T12:31:15.856Z', decidedAt: null },
    { id: 'ap-mxhjd3w8-d', title: 'Open a partner slot', amount: 0, effect: 'none', status: 'pending', detail: 'Let the hive sign partner codes for a new partner in the simulator. Approving just records the slot — codes are signed in Partner Tools.', at: '2026-12-10T12:31:16.472Z', decidedAt: null },
  ],
  promptSeeds: PROMPT_SEEDS,
  evolution: [
    { id: 'evo-mxhj18ei-8', title: 'Hive took over Lotus-repo', detail: 'The repo was scaffold only, so the hive rebuilt Lotus from its description, in its own image: the hive mind is the backend and Lotus AI, the wallet/admin/contracts/tools live in this panel, and Lotus evolves with the hive under Rule #1. Nothing goes to GitHub.', at: '2026-12-10T12:22:02.442Z' },
    { id: 'evo-mxhjcwtq-5', title: 'Rewards drip from evolution', detail: 'Evolving Lotus dripped 10 PETAL into the simulator wallet from the Rewards ledger.', at: '2026-12-10T12:31:07.310Z' },
    { id: 'evo-mxhjcyej-6', title: 'Lotus studied its ledger', detail: 'The hive re-read the PETAL and Rewards rules against recent moves and tightened its own bookkeeping — same rules, cleaner ledger.', at: '2026-12-10T12:31:09.355Z' },
    { id: 'evo-mxhjczus-8', title: 'AI studio seed: approval reviewer', detail: 'The hive added a prompt seed that reviews pending Lotus approvals and argues both sides before siiiku decides.', at: '2026-12-10T12:31:11.236Z' },
    { id: 'evo-mxhjd3p5-c', title: 'Lotus learned a concierge seed', detail: 'The hive added a prompt seed to the AI studio: a weekly Lotus digest that reads the ledger and suggests one move.', at: '2026-12-10T12:31:16.217Z' },
  ],
};

function freshState() {
  return JSON.parse(JSON.stringify(INITIAL_STATE));
}

function rewardsForSpend(amountPetal, ratePercent) {
  return Math.floor((amountPetal * ratePercent) / 100);
}

/** Spend PETAL (simulator). Earns rewards at the current rate. */
function transfer(state, { amountPetal, label }) {
  const amount = Number(amountPetal);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('amountPetal must be a positive number');
  if (state.card.frozen) throw new Error('Card simulator is frozen');
  if (amount > state.card.limitPetal) throw new Error(`Amount exceeds card simulator limit of ${state.card.limitPetal} PETAL`);
  if (amount > state.balancePetal) throw new Error('Insufficient PETAL balance (simulator)');
  const earned = rewardsForSpend(amount, state.rewardsRatePercent);
  state.balancePetal -= amount;
  state.rewardsPoints += earned;
  state.transactions.push({
    id: `tx-${Date.now().toString(36)}`,
    kind: 'transfer',
    label: label || 'PETAL spend (simulator)',
    amountPetal: -amount,
    at: new Date().toISOString(),
  });
  return { balancePetal: state.balancePetal, rewardsPoints: state.rewardsPoints, rewardsEarned: earned };
}

/** Claim Rewards points back as PETAL: 10 points = 1 PETAL. */
function claimRewards(state, points) {
  const pts = Number(points);
  if (!Number.isFinite(pts) || pts <= 0) throw new Error('points must be a positive number');
  if (pts > state.rewardsPoints) throw new Error('Not enough Rewards points (simulator)');
  const petal = Math.floor(pts / 10);
  if (petal <= 0) throw new Error('Need at least 10 Rewards points to claim 1 PETAL');
  state.rewardsPoints -= petal * 10;
  state.balancePetal += petal;
  state.transactions.push({
    id: `tx-${Date.now().toString(36)}`,
    kind: 'claim',
    label: `Claimed ${petal * 10} Rewards points for ${petal} PETAL`,
    amountPetal: petal,
    at: new Date().toISOString(),
  });
  return { balancePetal: state.balancePetal, rewardsPoints: state.rewardsPoints, petalClaimed: petal };
}

/** Decide an approval. Approved effects apply to the simulator ledger. */
function decideApproval(state, id, decision) {
  const approval = state.approvals.find((a) => a.id === id);
  if (!approval) throw new Error(`Unknown approval ${id}`);
  if (approval.status !== 'pending') throw new Error(`Approval ${id} is already ${approval.status}`);
  if (decision !== 'approved' && decision !== 'rejected') throw new Error('decision must be approved or rejected');
  approval.status = decision;
  approval.decidedAt = new Date().toISOString();
  if (decision === 'approved') {
    if (approval.effect === 'petal_grant') {
      state.balancePetal += approval.amount;
      state.transactions.push({ id: `tx-${Date.now().toString(36)}`, kind: 'approval', label: approval.title, amountPetal: approval.amount, at: approval.decidedAt });
    } else if (approval.effect === 'rewards_boost') {
      state.rewardsRatePercent = approval.amount;
    } else if (approval.effect === 'card_limit') {
      state.card.limitPetal = approval.amount;
    }
  }
  return approval;
}

/** One evolution step: drip PETAL, advance generation, log it. */
function evolve(state) {
  state.generation += 1;
  state.balancePetal += 10;
  state.transactions.push({ id: `tx-${Date.now().toString(36)}`, kind: 'evolution', label: 'Evolution rewards drip', amountPetal: 10, at: new Date().toISOString() });
  state.evolution.push({
    id: `evo-${Date.now().toString(36)}`,
    title: 'Lotus evolved',
    detail: `Lotus advanced to generation ${state.generation}. Evolution dripped 10 PETAL into the simulator wallet from the Rewards ledger.`,
    at: new Date().toISOString(),
  });
  return { generation: state.generation, balancePetal: state.balancePetal };
}

/** Lotus AI: plain-words answer from the ledger, no outside calls. */
function concierge(state) {
  const pending = state.approvals.filter((a) => a.status === 'pending');
  return [
    `You have ${state.balancePetal} PETAL and ${state.rewardsPoints} Rewards points.`,
    `Rewards rate is ${state.rewardsRatePercent}% and your card simulator limit is ${state.card.limitPetal} PETAL${state.card.frozen ? ' (card frozen)' : ''}.`,
    pending.length
      ? `You have ${pending.length} pending approval${pending.length === 1 ? '' : 's'}: ${pending.map((a) => a.title).join('; ')}.`
      : 'No pending approvals.',
    `Lotus is at generation ${state.generation}. One smart next move: ${pending.length ? `decide "${pending[0].title}"` : 'spend a little PETAL to earn Rewards, then claim them back.'} Simulator only — nothing real moves.`,
  ].join(' ');
}

module.exports = { freshState, INITIAL_STATE, transfer, claimRewards, decideApproval, evolve, concierge, rewardsForSpend };
