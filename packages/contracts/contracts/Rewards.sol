// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Petal.sol";

/// @title Rewards — Lotus Rewards points ledger
/// @notice Reference implementation of the Rewards rules.
/// SIMULATOR ONLY. Do not deploy with real funds or real keys.
/// Spending PETAL earns Rewards points at `rewardsRatePercent`
/// (15% at push time). Claiming converts points back to PETAL at
/// 10 points = 1 PETAL. The same rules run in JavaScript in
/// packages/contracts/src/ledger.js and apps/backend/src/lotus.js.
contract Rewards {
    Petal public immutable petal;

    /// @notice Rewards rate in percent. 15 at push time.
    uint256 public rewardsRatePercent = 15;
    uint256 public constant POINTS_PER_PETAL = 10;

    mapping(address => uint256) public rewardsPoints;
    address public admin;

    event RewardsEarned(address indexed holder, uint256 spent, uint256 earned);
    event RewardsClaimed(address indexed holder, uint256 points, uint256 petal);
    event RateChanged(uint256 newRate);

    constructor(address _petal) {
        petal = Petal(_petal);
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Rewards: admin only");
        _;
    }

    /// @notice Record a PETAL spend and credit Rewards points.
    function recordSpend(address holder, uint256 amountPetal) external onlyAdmin returns (uint256 earned) {
        earned = (amountPetal * rewardsRatePercent) / 100;
        rewardsPoints[holder] += earned;
        emit RewardsEarned(holder, amountPetal, earned);
        return earned;
    }

    /// @notice Claim points back as PETAL: 10 points = 1 PETAL.
    function claim(uint256 points) external returns (uint256 petalOut) {
        require(rewardsPoints[msg.sender] >= points, "Rewards: not enough points");
        petalOut = points / POINTS_PER_PETAL;
        require(petalOut > 0, "Rewards: need at least 10 points");
        uint256 spentPoints = petalOut * POINTS_PER_PETAL;
        rewardsPoints[msg.sender] -= spentPoints;
        petal.mintForClaim(msg.sender, petalOut);
        emit RewardsClaimed(msg.sender, spentPoints, petalOut);
        return petalOut;
    }

    function setRate(uint256 newRate) external onlyAdmin {
        rewardsRatePercent = newRate;
        emit RateChanged(newRate);
    }
}
