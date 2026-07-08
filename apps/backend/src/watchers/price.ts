import { getAddress } from "viem";
import { BDEX_V2, bdexPairAbi, getDeployedAddresses } from "../lib/config.js";
import { publicClient } from "../lib/chain.js";

/// Reads the DemoToken/WBOT pair reserves and returns the price of DemoToken
/// denominated in native BOT (i.e. how much BOT one DemoToken is worth).
export async function getDemoTokenPriceInBot(): Promise<number> {
  const chainId = await publicClient.getChainId();
  const { demoToken, demoPair } = getDeployedAddresses(chainId);
  if (!demoToken || !demoPair) {
    throw new Error("demoToken/demoPair not configured for this chain");
  }

  const [reserve0, reserve1] = await publicClient.readContract({
    address: demoPair as `0x${string}`,
    abi: bdexPairAbi,
    functionName: "getReserves",
  });
  const token0 = await publicClient.readContract({
    address: demoPair as `0x${string}`,
    abi: bdexPairAbi,
    functionName: "token0",
  });

  const demoTokenIsToken0 = getAddress(token0) === getAddress(demoToken);
  const [reserveDemo, reserveBot] = demoTokenIsToken0 ? [reserve0, reserve1] : [reserve1, reserve0];

  if (reserveDemo === 0n) return 0;
  // price in BOT per 1 DemoToken, both 18 decimals.
  return Number(reserveBot) / Number(reserveDemo);
}
