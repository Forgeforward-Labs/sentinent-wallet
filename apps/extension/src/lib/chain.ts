import { createPublicClient, http } from "viem";
import { bohrTestnet, getDeployedAddresses, sentinelWalletFactoryAbi } from "@repo/config";

export const publicClient = createPublicClient({
  chain: bohrTestnet,
  transport: http(),
});

export function sentinelWalletFactoryAddress(): `0x${string}` {
  const { sentinelWalletFactory } = getDeployedAddresses(bohrTestnet.id);
  if (!sentinelWalletFactory) {
    throw new Error("SentinelWalletFactory not deployed for this chain yet.");
  }
  return sentinelWalletFactory as `0x${string}`;
}

/// Counterfactual (CREATE2) Sentinel wallet address for an owner, before
/// it's actually deployed on-chain.
///
/// The explicit `as` cast below works around a TypeScript generic-recursion
/// limitation that only manifests at whole-program scale in this repo (an
/// isolated repro of this exact readContract call compiles clean; the
/// runtime behavior of viem's readContract is unaffected).
export async function computeSentinelAddress(owner: `0x${string}`, salt: bigint): Promise<`0x${string}`> {
  const readGetAddress = publicClient.readContract as unknown as (args: {
    address: `0x${string}`;
    abi: typeof sentinelWalletFactoryAbi;
    functionName: "getAddress";
    args: [`0x${string}`, bigint];
  }) => Promise<`0x${string}`>;

  return readGetAddress({
    address: sentinelWalletFactoryAddress(),
    abi: sentinelWalletFactoryAbi,
    functionName: "getAddress",
    args: [owner, salt],
  });
}

export function explorerAddressUrl(address: string): string {
  return `https://scan.bohr.life/address/${address}`;
}

export function explorerTxUrl(hash: string): string {
  return `https://scan.bohr.life/tx/${hash}`;
}
