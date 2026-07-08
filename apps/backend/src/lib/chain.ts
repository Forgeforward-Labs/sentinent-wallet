import { createPublicClient, createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bohrTestnet } from "@repo/config";
import { env } from "./env.js";

export const publicClient = createPublicClient({
  chain: bohrTestnet,
  transport: http(env.BOHR_RPC_URL),
});

export function walletClientFromPrivateKey(privateKey: Hex) {
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    account,
    chain: bohrTestnet,
    transport: http(env.BOHR_RPC_URL),
  });
}

export function explorerTxUrl(txHash: string): string {
  return `https://scan.bohr.life/tx/${txHash}`;
}
