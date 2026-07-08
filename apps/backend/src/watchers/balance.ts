import { formatEther, formatUnits } from "viem";
import { erc20Abi } from "../lib/config.js";
import { publicClient } from "../lib/chain.js";

export async function getNativeBalance(address: string): Promise<number> {
  const balance = await publicClient.getBalance({ address: address as `0x${string}` });
  return Number(formatEther(balance));
}

export async function getTokenBalance(tokenAddress: string, address: string): Promise<number> {
  const [balance, decimals] = await Promise.all([
    publicClient.readContract({
      address: tokenAddress as `0x${string}`,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [address as `0x${string}`],
    }),
    publicClient.readContract({
      address: tokenAddress as `0x${string}`,
      abi: erc20Abi,
      functionName: "decimals",
    }),
  ]);
  return Number(formatUnits(balance, decimals));
}
