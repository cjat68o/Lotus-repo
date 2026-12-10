/**
 * JavaScript mirror of the PETAL / Rewards Solidity rules.
 * Same rules as contracts/Petal.sol and contracts/Rewards.sol:
 * spend earns rewards at rewardsRatePercent, claim at 10 points = 1 PETAL,
 * card limit enforced per spend. Simulator only.
 */
'use strict';

function rewardsForSpend(amountPetal, ratePercent) {
  return Math.floor((amountPetal * ratePercent) / 100);
}

function claimablePetal(points) {
  return Math.floor(points / 10);
}

function canSpend({ balancePetal, cardLimit, frozen }, amountPetal) {
  if (frozen) return { ok: false, reason: 'Card simulator is frozen' };
  if (amountPetal > cardLimit) return { ok: false, reason: `Amount exceeds card simulator limit of ${cardLimit} PETAL` };
  if (amountPetal > balancePetal) return { ok: false, reason: 'Insufficient PETAL balance (simulator)' };
  return { ok: true };
}

module.exports = { rewardsForSpend, claimablePetal, canSpend };
