import { formatEther } from "viem";
import { publicClient } from "./chain";

export interface Balances {
  eoaBot: string;
  sentinelBot: string;
}

export async function getBalances(eoaAddress: string | null, sentinelAddress: string | null): Promise<Balances> {
  const [eoaBalance, sentinelBalance] = await Promise.all([
    eoaAddress ? publicClient.getBalance({ address: eoaAddress as `0x${string}` }) : Promise.resolve(0n),
    sentinelAddress
      ? publicClient.getBalance({ address: sentinelAddress as `0x${string}` })
      : Promise.resolve(0n),
  ]);
  return {
    eoaBot: formatEther(eoaBalance),
    sentinelBot: formatEther(sentinelBalance),
  };
}

export async function isSentinelDeployed(sentinelAddress: string): Promise<boolean> {
  const code = await publicClient.getCode({ address: sentinelAddress as `0x${string}` });
  return !!code && code !== "0x";
}
