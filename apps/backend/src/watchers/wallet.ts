import { getAddress } from "viem";
import { publicClient } from "../lib/chain.js";

export interface WalletActivityEvent {
  from: string;
  to: string | null;
  value: bigint;
  hash: string;
}

/// Polls the latest block for transactions touching `watchAddress`. Callers
/// track `lastCheckedBlock` themselves and pass the range to scan.
export async function scanBlocksForActivity(
  watchAddress: string,
  fromBlock: bigint,
  toBlock: bigint
): Promise<WalletActivityEvent[]> {
  const events: WalletActivityEvent[] = [];
  const target = getAddress(watchAddress);

  for (let blockNumber = fromBlock; blockNumber <= toBlock; blockNumber++) {
    const block = await publicClient.getBlock({ blockNumber, includeTransactions: true });
    for (const tx of block.transactions) {
      if (typeof tx === "string") continue;
      const from = getAddress(tx.from);
      const to = tx.to ? getAddress(tx.to) : null;
      if (from === target || to === target) {
        events.push({ from, to, value: tx.value, hash: tx.hash });
      }
    }
  }
  return events;
}

export async function getLatestBlockNumber(): Promise<bigint> {
  return publicClient.getBlockNumber();
}
