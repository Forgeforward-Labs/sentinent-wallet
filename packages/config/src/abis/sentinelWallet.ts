import { parseAbi } from "viem";

export const sentinelWalletAbi = parseAbi([
  "function owner() view returns (address)",
  "function paused() view returns (bool)",
  "function sessionKeys(address agent) view returns (uint48 expiry, uint128 dailyLimit, uint128 spentToday, uint32 lastResetDay, bool active)",
  "function allowedContracts(address agent, address target) view returns (bool)",
  "function allowedSelectors(address agent, bytes4 selector) view returns (bool)",
  "function execute(address target, uint256 value, bytes data)",
  "function executeBatch(address[] targets, uint256[] values, bytes[] datas)",
  "function registerSessionKey(address agent, uint48 expiry, uint128 dailyLimit, address[] contracts_, bytes4[] selectors)",
  "function revokeSessionKey(address agent)",
  "function pause()",
  "function unpause()",
  "event SessionKeyRegistered(address indexed agent, uint48 expiry, uint128 dailyLimit)",
  "event SessionKeyRevoked(address indexed agent)",
  "event AgentExecuted(address indexed agent, address target, uint256 value)",
  "event WalletPaused()",
  "event WalletUnpaused()",
]);

export const sentinelWalletFactoryAbi = parseAbi([
  "function createWallet(address owner, uint256 salt) returns (address wallet)",
  "function getAddress(address owner, uint256 salt) view returns (address)",
  "event WalletCreated(address indexed wallet, address indexed owner)",
]);
