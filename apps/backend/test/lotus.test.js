/**
 * Lotus Core tests. Run: pnpm --filter lotus-backend test
 * (or: node apps/backend/test/lotus.test.js)
 */
'use strict';

const assert = require('node:assert');
const { freshState, transfer, claimRewards, decideApproval, evolve, concierge } = require('../src/lotus');

const state = freshState();
assert.strictEqual(state.balancePetal, 310);
assert.strictEqual(state.rewardsPoints, 120);
assert.strictEqual(state.rewardsRatePercent, 15);
assert.strictEqual(state.generation, 9);
assert.strictEqual(state.promptSeeds.length, 5, 'five unique prompt seeds');
assert.strictEqual(state.approvals.filter((a) => a.status === 'pending').length, 3);

const spent = transfer(state, { amountPetal: 40, label: 'Test spend' });
assert.strictEqual(spent.balancePetal, 270);
assert.strictEqual(spent.rewardsEarned, 6);

assert.throws(() => transfer(state, { amountPetal: 200 }), /card simulator limit/);
assert.throws(() => transfer(state, { amountPetal: 9999 }), /card simulator limit|Insufficient/);

const claimed = claimRewards(state, 100);
assert.strictEqual(claimed.petalClaimed, 10);
assert.strictEqual(claimed.balancePetal, 280);

const before = state.generation;
evolve(state);
assert.strictEqual(state.generation, before + 1);
assert.strictEqual(state.balancePetal, 290);

assert.match(concierge(state), /PETAL/);
assert.match(concierge(state), /Simulator only/);

console.log('lotus-backend: all Lotus Core tests passed (simulator only).');
