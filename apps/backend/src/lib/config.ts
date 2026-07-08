import { defineChain, parseAbi } from "viem";

export const bohrTestnet = defineChain({
  id: 968,
  name: "Bohr Testnet",
  nativeCurrency: { name: "BOT", symbol: "BOT", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.bohr.life"] } },
  blockExplorers: { default: { name: "Bohr Explorer", url: "https://scan.bohr.life" } },
  testnet: true,
});

export const BDEX_V2 = {
  factory: "0x65b8e98ceA190d8c28B3e4716402027f634d15a3",
  router:  "0xD6425a02f0845B8D99e349C34D2E7A576E177345",
  wbot:    "0xD5452816194a3784dBa983426cCe7c122F4abd30",
} as const;

const deployedAddresses: Record<number, { chainId: number; sentinelWalletFactory?: string; demoToken?: string; demoPair?: string }> = {
  968: {
    chainId: 968,
    sentinelWalletFactory: "0x592b56644ca7adb298ec373ec10a36f435b9f410",
    demoToken: "0xbb94c147309e5af3db8b8fda7dc61a9c1a0e398f",
    demoPair:  "0x5618c7a91C94DB9651E52E3C9D55c06dE0789018",
  },
};

export function getDeployedAddresses(chainId: number) {
  const entry = deployedAddresses[chainId];
  if (!entry) throw new Error(`No deployed addresses for chain ${chainId}`);
  return entry;
}

export const bdexRouterAbi = parseAbi([
  "function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable returns (uint256[] amounts)",
  "function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[] amounts)",
]);

export const bdexPairAbi = parseAbi([
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
]);

export const erc20Abi = parseAbi([
  "function balanceOf(address account) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
]);

export const sentinelWalletAbi = parseAbi([
  "function execute(address target, uint256 value, bytes data)",
  "function registerSessionKey(address agent, uint48 expiry, uint128 dailyLimit, address[] contracts_, bytes4[] selectors)",
  "function revokeSessionKey(address agent)",
  "function sessionKeys(address agent) view returns (uint48 expiry, uint128 dailyLimit, uint128 spentToday, uint32 lastResetDay, bool active)",
]);
