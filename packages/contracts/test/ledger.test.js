/**
 * Simulator tests for the PETAL / Rewards ledger rules.
 * Run: pnpm test:contracts
 * Mirrors the live Lotus state at push time (310 PETAL, 120 points, 15%).
 */
'use strict';

const assert = require('node:assert');
const { rewardsForSpend, claimablePetal, canSpend } = require('../src/ledger');
const { freshState, transfer, claimRewards, decideApproval } = require('../../../apps/backend/src/lotus');

assert.strictEqual(rewardsForSpend(40, 15), 6, '40 PETAL at 15% earns 6 Rewards');
assert.strictEqual(rewardsForSpend(100, 15), 15);
assert.strictEqual(claimablePetal(120), 12, '120 points claim as 12 PETAL');
assert.strictEqual(claimablePetal(9), 0, 'fewer than 10 points claim nothing');

assert.deepStrictEqual(canSpend({ balancePetal: 310, cardLimit: 150, frozen: false }, 40), { ok: true });
assert.strictEqual(canSpend({ balancePetal: 310, cardLimit: 150, frozen: false }, 200).ok, false, 'over card limit');
assert.strictEqual(canSpend({ balancePetal: 10, cardLimit: 150, frozen: false }, 40).ok, false, 'over balance');
assert.strictEqual(canSpend({ balancePetal: 310, cardLimit: 150, frozen: true }, 40).ok, false, 'frozen card');

// Live-state replay: 40 PETAL spend from the snapshot state.
const state = freshState();
assert.strictEqual(state.balancePetal, 310);
const spent = transfer(state, { amountPetal: 40, label: 'Test spend' });
assert.strictEqual(spent.balancePetal, 270);
assert.strictEqual(spent.rewardsEarned, 6);
assert.strictEqual(spent.rewardsPoints, 126);

// Claim 100 points -> 10 PETAL.
const claimed = claimRewards(state, 100);
assert.strictEqual(claimed.petalClaimed, 10);
assert.strictEqual(claimed.balancePetal, 280);
assert.strictEqual(claimed.rewardsPoints, 26);

// Pending approval applies its effect when approved.
const pending = state.approvals.find((a) => a.id === 'ap-mxhjd3f4-9');
assert.strictEqual(pending.status, 'pending');
decideApproval(state, 'ap-mxhjd3f4-9', 'approved');
assert.strictEqual(state.rewardsRatePercent, 17);

console.log('lotus-contracts: all ledger tests passed (simulator only).');
