// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SentinelWallet
/// @notice Smart contract wallet with an owner (full access) and scoped,
/// permissioned session keys (agent access). Execution is a direct call from
/// whichever EOA (owner or session key) sends the transaction -- there is no
/// EntryPoint/UserOperation/bundler hop. Assets spent still come out of this
/// contract's own balance; gas is paid by the calling EOA.
contract SentinelWallet {
    address public owner;
    bool public paused;

    struct SessionKeyPolicy {
        uint48 expiry;
        uint128 dailyLimit;
        uint128 spentToday;
        uint32 lastResetDay;
        bool active;
    }

    mapping(address => SessionKeyPolicy) public sessionKeys;
    mapping(address => mapping(address => bool)) public allowedContracts;
    mapping(address => mapping(bytes4 => bool)) public allowedSelectors;

    event SessionKeyRegistered(address indexed agent, uint48 expiry, uint128 dailyLimit);
    event SessionKeyRevoked(address indexed agent);
    event AgentExecuted(address indexed agent, address target, uint256 value);
    event WalletPaused();
    event WalletUnpaused();

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "wallet paused");
        _;
    }

    constructor(address owner_) {
        owner = owner_;
    }

    // -- Execution --

    /// @notice Executes a single call. Owner has full access; any other
    /// caller must be an active session key whose permissions cover the
    /// target/selector/value, or this reverts.
    function execute(
        address target,
        uint256 value,
        bytes calldata data
    ) external whenNotPaused {
        if (msg.sender != owner) {
            bytes4 selector = data.length >= 4 ? bytes4(data[0:4]) : bytes4(0);
            _checkAndConsumeSessionKeyPermission(msg.sender, target, selector, value);
        }
        _call(target, value, data);
    }

    function executeBatch(
        address[] calldata targets,
        uint256[] calldata values,
        bytes[] calldata datas
    ) external onlyOwner whenNotPaused {
        require(
            targets.length == values.length && values.length == datas.length,
            "length mismatch"
        );
        for (uint256 i = 0; i < targets.length; i++) {
            _call(targets[i], values[i], datas[i]);
        }
    }

    // -- Session Key Management (owner only) --

    function registerSessionKey(
        address agent,
        uint48 expiry,
        uint128 dailyLimit,
        address[] calldata contracts_,
        bytes4[] calldata selectors
    ) external onlyOwner {
        sessionKeys[agent] = SessionKeyPolicy({
            expiry: expiry,
            dailyLimit: dailyLimit,
            spentToday: 0,
            lastResetDay: uint32(block.timestamp / 1 days),
            active: true
        });

        for (uint256 i = 0; i < contracts_.length; i++) {
            allowedContracts[agent][contracts_[i]] = true;
        }
        for (uint256 i = 0; i < selectors.length; i++) {
            allowedSelectors[agent][selectors[i]] = true;
        }

        emit SessionKeyRegistered(agent, expiry, dailyLimit);
    }

    function revokeSessionKey(address agent) external onlyOwner {
        sessionKeys[agent].active = false;
        emit SessionKeyRevoked(agent);
    }

    // -- Permission Check --

    function _checkAndConsumeSessionKeyPermission(
        address agent,
        address target,
        bytes4 selector,
        uint256 value
    ) internal {
        SessionKeyPolicy storage policy = sessionKeys[agent];

        require(policy.active, "session key inactive");
        require(block.timestamp <= policy.expiry, "session expired");
        require(allowedContracts[agent][target], "contract not allowed");
        require(allowedSelectors[agent][selector], "selector not allowed");

        uint32 today = uint32(block.timestamp / 1 days);
        if (today > policy.lastResetDay) {
            policy.spentToday = 0;
            policy.lastResetDay = today;
        }

        require(policy.spentToday + uint128(value) <= policy.dailyLimit, "daily limit exceeded");
        policy.spentToday += uint128(value);

        emit AgentExecuted(agent, target, value);
    }

    // -- Emergency --

    function pause() external onlyOwner {
        paused = true;
        emit WalletPaused();
    }

    function unpause() external onlyOwner {
        paused = false;
        emit WalletUnpaused();
    }

    // -- Internal --

    function _call(address target, uint256 value, bytes calldata data) internal {
        (bool success, bytes memory result) = target.call{value: value}(data);
        if (!success) {
            assembly {
                revert(add(result, 32), mload(result))
            }
        }
    }

    receive() external payable {}
}
