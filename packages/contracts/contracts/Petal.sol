// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title PETAL — Lotus simulator token
/// @notice Reference implementation of the PETAL ledger rules.
/// SIMULATOR ONLY. Do not deploy with real funds or real keys.
/// The running simulator enforces the same rules in JavaScript
/// (packages/contracts/src/ledger.js, apps/backend/src/lotus.js).
/// In the AI app the hive enforces these rules itself; no chain.
contract Petal {
    string public constant name = "Lotus PETAL";
    string public constant symbol = "PETAL";
    uint8 public constant decimals = 0;

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;

    /// @notice Card simulator limit, in PETAL per spend. 150 at push time.
    uint256 public cardLimit = 150;
    mapping(address => bool) public cardFrozen;

    address public admin;
    address public rewards;

    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Grant(address indexed to, uint256 amount, string label);
    event CardLimitChanged(uint256 newLimit);

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "PETAL: admin only");
        _;
    }

    function setRewards(address _rewards) external onlyAdmin {
        rewards = _rewards;
    }

    /// @notice Simulator grant (the hive takeover grant was 250 PETAL).
    function grant(address to, uint256 amount) external onlyAdmin {
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Grant(to, amount, "simulator grant");
        emit Transfer(address(0), to, amount);
    }

    /// @notice Spend PETAL. Enforces card limit and frozen state.
    function spend(address from, uint256 amount) external returns (uint256 rewardsEarned) {
        require(msg.sender == rewards, "PETAL: rewards contract only");
        require(!cardFrozen[from], "PETAL: card frozen");
        require(amount <= cardLimit, "PETAL: exceeds card limit");
        require(balanceOf[from] >= amount, "PETAL: insufficient balance");
        balanceOf[from] -= amount;
        totalSupply -= amount;
        emit Transfer(from, address(0), amount);
        return amount; // Rewards contract applies the rate; see Rewards.sol
    }

    function mintForClaim(address to, uint256 amount) external {
        require(msg.sender == rewards, "PETAL: rewards contract only");
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function setCardLimit(uint256 newLimit) external onlyAdmin {
        cardLimit = newLimit;
        emit CardLimitChanged(newLimit);
    }

    function setCardFrozen(address holder, bool frozen) external onlyAdmin {
        cardFrozen[holder] = frozen;
    }
}
